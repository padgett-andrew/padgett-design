import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_ACCENTS, ALL_MINERAL_HUES } from "../src/tokens";
import {
  contrastRatio,
  parseCssBlocks,
  parseDeclarations,
  readCss,
  resolveCascadedHtmlTokens,
  resolveCssToken,
  REPO_ROOT as rootDir,
  toOpaqueRgb,
} from "./css-test-utils";

const ALL_OPAQUE_SURFACES = [
  "--pd-color-bg",
  "--pd-color-bg-outer",
  "--pd-color-surface",
  "--pd-color-surface-calm",
  "--pd-color-surface-elevated",
  "--pd-color-surface-sheet",
  "--pd-color-surface-hover",
] as const;

describe("@apadgett/design package integrity", () => {
  it("exports all documented CSS, JS, wildcard subpaths, and Newsreader (normal + italic) + Plus Jakarta Sans font files on disk", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8")) as {
      exports: Record<string, string | { default: string; types?: string; solid?: string }>;
    };
    for (const [key, target] of Object.entries(pkg.exports)) {
      const rel = typeof target === "string" ? target : target.default;
      if (!key.includes("*")) {
        expect(fs.existsSync(path.join(rootDir, rel)), `Missing export target ${rel}`).toBe(true);
        continue;
      }

      // Verify wildcard export patterns match actual files on disk
      const [prefix, suffix] = rel.split("*");
      const dir = path.join(rootDir, prefix ?? "");
      expect(fs.existsSync(dir), `Missing wildcard export dir ${dir}`).toBe(true);
      const matches = fs
        .readdirSync(dir)
        .filter(
          (name) => name.endsWith(suffix ?? "") && fs.statSync(path.join(dir, name)).isFile()
        );
      expect(
        matches.length,
        `Wildcard export "${key}" -> "${rel}" matched 0 files`
      ).toBeGreaterThan(0);
    }

    // Verify specific .ts and nested primitives/* solid subpath exports resolve cleanly
    for (const subpath of [
      "./swipe",
      "./solid/charts",
      "./solid/sheet-swipe",
      "./solid/primitives/*",
      "./solid/*",
    ]) {
      expect(pkg.exports[subpath], `Missing export map entry "${subpath}"`).toBeDefined();
    }

    const fontFiles = fs
      .readdirSync(path.join(rootDir, "fonts"))
      .filter((f) => f.endsWith(".woff2"));
    expect(fontFiles.length).toBeGreaterThanOrEqual(9);
    for (const file of fontFiles) {
      const size = fs.statSync(path.join(rootDir, "fonts", file)).size;
      expect(size, `${file} must be >= 8KB to avoid Vite data-URL inlining`).toBeGreaterThanOrEqual(
        8192
      );
      expect(file.toLowerCase()).not.toContain("fraunces");
    }

    const tokensCss = readCss("tokens.css");
    expect(tokensCss).toContain('"Newsreader Variable", "Newsreader Fallback"');
    expect(tokensCss).toContain('"Plus Jakarta Sans Variable", "Plus Jakarta Sans Fallback"');
    expect(tokensCss).not.toMatch(/fraunces/i);

    const fontsCss = readCss("fonts.css");
    expect(fontsCss).toContain('font-family: "Newsreader Variable"');
    expect(fontsCss).toContain('font-family: "Newsreader Fallback"');
    expect(fontsCss).toContain('font-family: "Plus Jakarta Sans Variable"');
    expect(fontsCss).toContain('font-family: "Plus Jakarta Sans Fallback"');
    expect(fontsCss).toContain("font-style: italic;");
    expect(fontsCss).toContain("size-adjust:");
    expect(fontsCss).toContain("ascent-override:");
    expect(fontsCss).toContain("descent-override:");
    expect(fontsCss).toContain("line-gap-override:");
    expect(fontsCss).toContain('format("woff2")');
    expect(fontsCss).not.toContain("woff2-variations");
    expect(fontsCss).not.toMatch(/fraunces/i);

    const fontBlocks = parseCssBlocks(fontsCss).filter((b) => b.selector === "@font-face");
    const fallbackBlocks = fontBlocks.filter((b) => {
      const fam = parseDeclarations(b.body).get("font-family") ?? "";
      return fam.includes("Fallback");
    });
    expect(fallbackBlocks.length).toBeGreaterThanOrEqual(3);
    for (const block of fallbackBlocks) {
      const decls = parseDeclarations(block.body);
      expect(decls.has("size-adjust"), `${decls.get("font-family")} missing size-adjust`).toBe(
        true
      );
      expect(
        decls.has("ascent-override"),
        `${decls.get("font-family")} missing ascent-override`
      ).toBe(true);
      expect(
        decls.has("descent-override"),
        `${decls.get("font-family")} missing descent-override`
      ).toBe(true);
      expect(
        decls.has("line-gap-override"),
        `${decls.get("font-family")} missing line-gap-override`
      ).toBe(true);
    }

    const referencedFonts = [...fontsCss.matchAll(/url\("\.\.\/\.\.\/fonts\/([^"]+\.woff2)"\)/g)]
      .map((m) => m[1])
      .filter((file): file is string => typeof file === "string");
    expect(referencedFonts.length).toBeGreaterThanOrEqual(9);
    for (const file of referencedFonts) {
      expect(fs.existsSync(path.join(rootDir, "fonts", file)), `Missing font ${file}`).toBe(true);
    }
  });

  it("maintains Dark/Light token parity and 100% Tailwind @theme inline coverage including shadows", () => {
    const tokensRaw = readCss("tokens.css");
    const tokenBlocks = parseCssBlocks(tokensRaw);
    const darkBlock = tokenBlocks.find((b) => b.selector === ":root, html.dark");
    const lightBlock = tokenBlocks.find((b) => b.selector === "html.light");
    expect(darkBlock, "tokens.css must keep :root, html.dark selector verbatim").toBeDefined();
    expect(lightBlock, "tokens.css must declare html.light").toBeDefined();

    // Verify downstream consumer regex compatibility (personal-finance/tests/design-css-helper.ts)
    expect(/:root,\s*html\.dark\s*\{([\s\S]*?)\n\}/.test(tokensRaw)).toBe(true);
    expect(/html\.light\s*\{([\s\S]*?)\n\}/.test(tokensRaw)).toBe(true);

    const darkDecls = parseDeclarations(darkBlock!.body);
    const lightDecls = parseDeclarations(lightBlock!.body);

    // Skeleton tokens must exist in both themes
    expect(darkDecls.has("--pd-color-skeleton")).toBe(true);
    expect(darkDecls.has("--pd-color-skeleton-shine")).toBe(true);
    expect(lightDecls.has("--pd-color-skeleton")).toBe(true);
    expect(lightDecls.has("--pd-color-skeleton-shine")).toBe(true);

    const nonThemeablePrefixes = ["--pd-font-", "--pd-radius-"];
    const aliasOnlyTokens = new Set([
      "--pd-color-accent",
      "--pd-color-accent-bright",
      "--pd-color-accent-soft",
      "--pd-color-on-accent",
      "--pd-color-status-up",
      "--pd-color-status-up-soft",
      "--pd-color-status-down",
      "--pd-color-status-down-soft",
      "--pd-color-status-checking",
      "--pd-color-status-checking-soft",
    ]);

    for (const key of darkDecls.keys()) {
      if (!key.startsWith("--pd-")) continue;
      if (nonThemeablePrefixes.some((p) => key.startsWith(p))) continue;
      if (aliasOnlyTokens.has(key)) continue;
      expect(lightDecls.has(key), `html.light missing override for ${key}`).toBe(true);
    }

    for (const key of lightDecls.keys()) {
      if (!key.startsWith("--pd-")) continue;
      expect(darkDecls.has(key), `Stray html.light token missing from dark: ${key}`).toBe(true);
    }

    // Verify 100% --pd-color-* & --pd-shadow-* <-> plain-CSS <-> Tailwind @theme inline parity
    const tailwindBlocks = parseCssBlocks(readCss("tailwind.css"));
    const themeInline = tailwindBlocks.find((b) => b.selector === "@theme inline");
    expect(themeInline, "tailwind.css must declare @theme inline").toBeDefined();
    const themeDecls = parseDeclarations(themeInline!.body);

    const pdColorKeys = [...darkDecls.keys()].filter((k) => k.startsWith("--pd-color-"));
    expect(pdColorKeys.length).toBeGreaterThanOrEqual(60);

    for (const pdKey of pdColorKeys) {
      const publicKey = pdKey.replace(/^--pd-/, "--");
      expect(
        darkDecls.get(publicKey),
        `tokens.css missing plain-CSS alias ${publicKey} -> var(${pdKey})`
      ).toBe(`var(${pdKey})`);
      expect(
        themeDecls.get(publicKey),
        `tailwind.css @theme inline missing ${publicKey} -> var(${pdKey})`
      ).toBe(`var(${pdKey})`);
    }

    for (const shadowKey of [
      "--shadow-card",
      "--shadow-card-sm",
      "--shadow-card-hover",
      "--shadow-sheet",
    ]) {
      const pdKey = shadowKey.replace(/^--/, "--pd-");
      expect(darkDecls.get(shadowKey)).toBe(`var(${pdKey})`);
      expect(themeDecls.get(shadowKey)).toBe(`var(${pdKey})`);
    }
  });

  it("defines all 8 accent presets with Dark/Light specificity selectors and zero typos", () => {
    const rawAccents = readCss("accents.css");
    expect(rawAccents).not.toMatch(/\bmacrome\b/i);

    const accentBlocks = parseCssBlocks(rawAccents);
    expect(accentBlocks.some((b) => b.selector === "[data-accent]")).toBe(true);

    for (const accent of ALL_ACCENTS) {
      const darkRule = accentBlocks.find((b) => {
        const sels = b.selector.split(",").map((s) => s.trim());
        return sels.includes(`[data-accent="${accent}"]`);
      });
      expect(darkRule, `accents.css missing dark preset for ${accent}`).toBeDefined();

      const darkSels = darkRule!.selector.split(",").map((s) => s.trim());
      expect(darkSels).toContain(`html.dark[data-accent="${accent}"]`);
      expect(darkSels).toContain(`html[data-accent="${accent}"]`);
      expect(darkSels[darkSels.length - 1]).toBe(`[data-accent="${accent}"]`);

      const consumerAccentRegex = new RegExp(
        `\\[data-accent="${accent}"\\]\\s*\\{([\\s\\S]*?)\\n\\}`
      );
      expect(
        consumerAccentRegex.test(rawAccents),
        `Consumer regex must match [data-accent="${accent}"] block`
      ).toBe(true);

      const decls = parseDeclarations(darkRule!.body);
      expect(decls.get("--pd-color-accent")).toBe(`var(--pd-color-${accent})`);
      expect(decls.get("--pd-color-accent-bright")).toBe(`var(--pd-color-${accent}-bright)`);
      expect(decls.get("--pd-color-accent-soft")).toBe(`var(--pd-color-${accent}-soft)`);
      expect(decls.get("--pd-color-on-accent")).toBe(`var(--pd-color-on-${accent})`);
      expect(decls.has("--pd-glow-primary")).toBe(true);
      expect(decls.has("--pd-glow-secondary")).toBe(true);

      const lightRule = accentBlocks.find((b) => {
        const sels = b.selector.split(",").map((s) => s.trim());
        return (
          sels.includes(`html.light[data-accent="${accent}"]`) &&
          sels.includes(`html.light [data-accent="${accent}"]`)
        );
      });
      expect(lightRule, `accents.css missing light glow override for ${accent}`).toBeDefined();
      const lightDecls = parseDeclarations(lightRule!.body);
      expect(lightDecls.has("--pd-glow-primary")).toBe(true);
      expect(lightDecls.has("--pd-glow-secondary")).toBe(true);
    }
  });

  it("resolves Dark and Light data-accent overrides above :root, html.dark and html.light", () => {
    const tokenBlocks = parseCssBlocks(readCss("tokens.css"));
    const accentBlocks = parseCssBlocks(readCss("accents.css"));
    const combinedBlocks = [...tokenBlocks, ...accentBlocks];

    const darkBase = parseDeclarations(
      tokenBlocks.find((b) => b.selector === ":root, html.dark")!.body
    );
    const lightBase = parseDeclarations(tokenBlocks.find((b) => b.selector === "html.light")!.body);

    const blueDarkGlow = darkBase.get("--pd-glow-primary")!;
    const blueDarkHex = darkBase.get("--pd-color-blue")!;

    for (const accent of ALL_ACCENTS) {
      const accentDarkRule = accentBlocks.find((b) =>
        b.selector
          .split(",")
          .map((s) => s.trim())
          .includes(`html.dark[data-accent="${accent}"]`)
      )!;
      const accentLightRule = accentBlocks.find((b) =>
        b.selector
          .split(",")
          .map((s) => s.trim())
          .includes(`html.light[data-accent="${accent}"]`)
      )!;
      const expectedDarkGlow = parseDeclarations(accentDarkRule.body).get("--pd-glow-primary")!;
      const expectedLightGlow = parseDeclarations(accentLightRule.body).get("--pd-glow-primary")!;

      const darkResolved = resolveCascadedHtmlTokens(combinedBlocks, {
        themeClass: "dark",
        accent,
      });
      expect(darkResolved.get("--pd-color-accent")).toBe(`var(--pd-color-${accent})`);
      const resolvedDarkAccentHex = resolveCssToken("--pd-color-accent", darkResolved);
      expect(resolvedDarkAccentHex).toBe(darkBase.get(`--pd-color-${accent}`));
      expect(darkResolved.get("--pd-glow-primary")).toBe(expectedDarkGlow);
      if (accent !== "blue") {
        expect(resolvedDarkAccentHex).not.toBe(blueDarkHex);
        expect(darkResolved.get("--pd-glow-primary")).not.toBe(blueDarkGlow);
      }

      const ssrResolved = resolveCascadedHtmlTokens(combinedBlocks, { accent });
      expect(ssrResolved.get("--pd-color-accent")).toBe(`var(--pd-color-${accent})`);
      expect(resolveCssToken("--pd-color-accent", ssrResolved)).toBe(
        darkBase.get(`--pd-color-${accent}`)
      );

      const lightResolved = resolveCascadedHtmlTokens(combinedBlocks, {
        themeClass: "light",
        accent,
      });
      expect(lightResolved.get("--pd-color-bg")).toBe("#f6f4ef");
      expect(lightResolved.get("--pd-color-accent")).toBe(`var(--pd-color-${accent})`);
      expect(resolveCssToken("--pd-color-accent", lightResolved)).toBe(
        lightBase.get(`--pd-color-${accent}`)
      );
      expect(lightResolved.get("--pd-glow-primary")).toBe(expectedLightGlow);
    }
  });

  it("enforces WCAG 2.1 AA contrast (>= 4.5:1) from real tokens.css across all 9 mineral hues and all 6 opaque surfaces", () => {
    const tokenBlocks = parseCssBlocks(readCss("tokens.css"));
    const darkDecls = parseDeclarations(
      tokenBlocks.find((b) => b.selector === ":root, html.dark")!.body
    );
    const lightOverrides = parseDeclarations(
      tokenBlocks.find((b) => b.selector === "html.light")!.body
    );
    const lightDecls = new Map<string, string>([...darkDecls, ...lightOverrides]);

    const themes: Array<{ name: string; tokens: Map<string, string> }> = [
      { name: "dark", tokens: darkDecls },
      { name: "light", tokens: lightDecls },
    ];

    for (const { name, tokens } of themes) {
      const bg = toOpaqueRgb(resolveCssToken("--pd-color-bg", tokens));
      const text = toOpaqueRgb(resolveCssToken("--pd-color-text", tokens));

      expect(contrastRatio(text, bg), `${name}: text on bg`).toBeGreaterThanOrEqual(14);

      // Text hierarchy across all opaque surfaces
      for (const surfaceToken of ALL_OPAQUE_SURFACES) {
        const surfRgb = toOpaqueRgb(resolveCssToken(surfaceToken, tokens));
        for (const textToken of [
          "--pd-color-text",
          "--pd-color-text-secondary",
          "--pd-color-muted",
        ]) {
          const fgRgb = toOpaqueRgb(resolveCssToken(textToken, tokens), surfRgb);
          expect(
            contrastRatio(fgRgb, surfRgb),
            `${name}: ${textToken} on ${surfaceToken}`
          ).toBeGreaterThanOrEqual(4.5);
        }
      }

      // Chart axis legibility
      const chartAxis = toOpaqueRgb(resolveCssToken("--pd-color-chart-axis", tokens));
      for (const surfTok of ["--pd-color-bg", "--pd-color-surface", "--pd-color-surface-calm"]) {
        const surfRgb = toOpaqueRgb(resolveCssToken(surfTok, tokens));
        expect(
          contrastRatio(chartAxis, surfRgb),
          `${name}: chart-axis on ${surfTok}`
        ).toBeGreaterThanOrEqual(4.5);
      }

      // Toast semantic pairs
      const toastSuccessBg = toOpaqueRgb(
        resolveCssToken("--pd-color-toast-success-bg", tokens),
        bg
      );
      const sageBright = toOpaqueRgb(resolveCssToken("--pd-color-sage-bright", tokens));
      expect(
        contrastRatio(sageBright, toastSuccessBg),
        `${name}: sage-bright on toast-success-bg`
      ).toBeGreaterThanOrEqual(4.5);

      const toastErrorBg = toOpaqueRgb(resolveCssToken("--pd-color-toast-error-bg", tokens), bg);
      const roseBase = toOpaqueRgb(resolveCssToken("--pd-color-rose", tokens));
      expect(
        contrastRatio(roseBase, toastErrorBg),
        `${name}: rose on toast-error-bg`
      ).toBeGreaterThanOrEqual(4.5);

      // Default accent checks
      const defaultAccent = toOpaqueRgb(resolveCssToken("--pd-color-accent", tokens));
      const defaultOnAccent = toOpaqueRgb(resolveCssToken("--pd-color-on-accent", tokens));
      expect(
        contrastRatio(defaultOnAccent, defaultAccent),
        `${name}: on-accent on accent`
      ).toBeGreaterThanOrEqual(4.5);

      // All 9 mineral hues across ALL 6 opaque surfaces (base, soft pill, and on-color fills)
      for (const hue of ALL_MINERAL_HUES) {
        const baseColor = toOpaqueRgb(resolveCssToken(`--pd-color-${hue}`, tokens));
        const brightColor = toOpaqueRgb(resolveCssToken(`--pd-color-${hue}-bright`, tokens));
        const softRaw = resolveCssToken(`--pd-color-${hue}-soft`, tokens);
        const onToken = hue === "rose" ? "--pd-color-on-danger" : `--pd-color-on-${hue}`;
        const onColor = toOpaqueRgb(resolveCssToken(onToken, tokens));

        expect(
          contrastRatio(onColor, baseColor),
          `${name}: ${onToken} on --pd-color-${hue}`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(onColor, brightColor),
          `${name}: ${onToken} on --pd-color-${hue}-bright`
        ).toBeGreaterThanOrEqual(4.5);

        for (const surfTok of ALL_OPAQUE_SURFACES) {
          const surfRgb = toOpaqueRgb(resolveCssToken(surfTok, tokens));
          expect(
            contrastRatio(baseColor, surfRgb),
            `${name}: --pd-color-${hue} on ${surfTok}`
          ).toBeGreaterThanOrEqual(4.5);

          const compositedSoft = toOpaqueRgb(softRaw, surfRgb);
          expect(
            contrastRatio(brightColor, compositedSoft),
            `${name}: --pd-color-${hue}-bright on ${hue}-soft over ${surfTok}`
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it("enforces tonal, skeleton, AA soft-pill, button hardening, cascade layering, focus-visible, reduced-motion, and dark-mode print invariants", () => {
    const primitivesCss = readCss("primitives.css");
    const motionPrintCss = readCss("motion-print.css");
    const baseCss = readCss("base.css");

    expect(primitivesCss).toContain('@import "./motion-print.css";');
    expect(primitivesCss).toContain(".tonal-panel");
    expect(primitivesCss).toContain(".tonal-tile");
    expect(primitivesCss).toContain(".scroll-strip");
    expect(primitivesCss).toContain(".bleed-mobile");
    expect(primitivesCss).toContain(".safe-pt");
    expect(primitivesCss).toContain(".safe-pb");
    expect(primitivesCss).toContain(".safe-pb-bare");
    expect(primitivesCss).toContain("min-height: 44px");

    const primitiveTopBlocks = parseCssBlocks(primitivesCss);
    const componentsLayer = primitiveTopBlocks.find((b) => b.selector === "@layer components");
    expect(componentsLayer).toBeDefined();
    const componentBlocks = parseCssBlocks(componentsLayer!.body);

    // Layered atmospheric & motion utilities live inside @layer components (never unlayered)
    for (const sel of [".ambient-glow", ".animate-fade-slide-in", ".pd-sheet-motion"]) {
      const rule = componentBlocks.find((b) => b.selector === sel);
      expect(rule, `Expected ${sel} inside @layer components`).toBeDefined();
    }
    const ambientDecls = parseDeclarations(
      componentBlocks.find((b) => b.selector === ".ambient-glow")!.body
    );
    expect(ambientDecls.has("transition")).toBe(false);

    // Hardened .btn-primary for non-Tailwind consumers
    const btnPrimary = componentBlocks.find((b) => b.selector === ".btn-primary");
    expect(btnPrimary).toBeDefined();
    const btnPrimaryDecls = parseDeclarations(btnPrimary!.body);
    expect(btnPrimaryDecls.get("border")).toBe("0");
    expect(btnPrimaryDecls.get("cursor")).toBe("pointer");
    expect(btnPrimaryDecls.get("font-family")).toBe("inherit");

    // Radii aligned onto --pd-radius-*
    const sanctuaryCardDecls = parseDeclarations(
      componentBlocks.find((b) => b.selector === ".sanctuary-card")!.body
    );
    expect(sanctuaryCardDecls.get("border-radius")).toBe("var(--pd-radius-xl)");
    const sanctuarySubDecls = parseDeclarations(
      componentBlocks.find((b) => b.selector === ".sanctuary-subcard")!.body
    );
    expect(sanctuarySubDecls.get("border-radius")).toBe("var(--pd-radius-md)");

    // Skeleton shimmer & borderless transparent-stop rules
    expect(motionPrintCss).toContain("@keyframes pdShimmer");
    const skeletonShared = componentBlocks.find(
      (b) =>
        b.selector.includes(".skeleton") &&
        b.selector.includes(".skeleton-text") &&
        b.selector.includes(".skeleton-circle")
    );
    expect(skeletonShared).toBeDefined();
    const skeletonDecls = parseDeclarations(skeletonShared!.body);
    expect(skeletonDecls.get("border")).toBe("0");
    expect(skeletonDecls.get("background-color")).toBe("var(--pd-color-skeleton)");
    expect(skeletonDecls.get("background-image")).toContain("transparent 0%");
    expect(skeletonDecls.get("background-image")).toContain("var(--pd-color-skeleton-shine) 50%");
    expect(skeletonDecls.get("background-image")).toContain("transparent 100%");

    // All 10 soft pills pair *-soft background with *-bright foreground
    const pillTones = ["accent", ...ALL_MINERAL_HUES] as const;
    for (const tone of pillTones) {
      const pillBlock = componentBlocks.find((b) => b.selector === `.pill-${tone}`);
      expect(pillBlock, `Missing .pill-${tone} rule in primitives.css`).toBeDefined();
      const pillDecls = parseDeclarations(pillBlock!.body);
      expect(pillDecls.get("background")).toBe(`var(--pd-color-${tone}-soft)`);
      expect(pillDecls.get("color")).toBe(`var(--pd-color-${tone}-bright)`);
    }

    // Button :focus-visible rings
    for (const btnSel of [".btn-primary:focus-visible", ".btn-secondary:focus-visible"]) {
      const btnFocus = componentBlocks.find((b) => b.selector === btnSel);
      expect(btnFocus, `Missing ${btnSel} rule`).toBeDefined();
      const decls = parseDeclarations(btnFocus!.body);
      expect(decls.get("outline")).toContain("var(--pd-color-accent)");
      expect(decls.get("outline-offset")).toBe("2px");
    }

    // base.css :focus-visible & @layer utilities
    const baseTopBlocks = parseCssBlocks(baseCss);
    const baseLayer = baseTopBlocks.find((b) => b.selector === "@layer base");
    expect(baseLayer).toBeDefined();
    const baseFocus = parseCssBlocks(baseLayer!.body).find((b) => b.selector === ":focus-visible");
    expect(baseFocus).toBeDefined();
    const baseFocusDecls = parseDeclarations(baseFocus!.body);
    expect(baseFocusDecls.get("outline")).toContain("var(--pd-color-accent)");
    expect(baseFocusDecls.get("outline-offset")).toBe("2px");
    expect(baseFocusDecls.has("border-radius")).toBe(false);

    const baseUtilsLayer = baseTopBlocks.find((b) => b.selector === "@layer utilities");
    expect(baseUtilsLayer).toBeDefined();
    expect(baseUtilsLayer!.body).toContain(".num");
    expect(baseUtilsLayer!.body).toContain(".font-display");

    // Unlayered prefers-reduced-motion in base.css and motion-print.css
    const baseReduced = baseTopBlocks.find(
      (b) => b.selector === "@media (prefers-reduced-motion: reduce)"
    );
    expect(baseReduced).toBeDefined();
    expect(baseReduced!.body).toContain("scroll-behavior: auto");

    const motionPrintBlocks = parseCssBlocks(motionPrintCss);
    const primReduced = motionPrintBlocks.find(
      (b) => b.selector === "@media (prefers-reduced-motion: reduce)"
    );
    expect(primReduced).toBeDefined();
    expect(primReduced!.body).toContain(".skeleton");
    expect(primReduced!.body).toContain("animation: none");
    expect(primReduced!.body).toContain("background-image: none");
    expect(primReduced!.body).toContain(".animate-fade-slide-in");
    expect(primReduced!.body).toContain("transform: none");

    // @media print resets dark-mode text, surface, mineral, and chart tokens for WCAG AA on white paper
    const printBlock = motionPrintBlocks.find((b) => b.selector === "@media print");
    expect(printBlock).toBeDefined();
    expect(printBlock!.body).toContain("--pd-color-text: #111111");
    expect(printBlock!.body).toContain("--pd-color-text-secondary:");
    expect(printBlock!.body).toContain("--pd-color-muted:");
    expect(printBlock!.body).toContain("--pd-color-bg: #ffffff");
    expect(printBlock!.body).toContain("--pd-color-blue-bright:");
    expect(printBlock!.body).toContain(".tonal-panel");
    expect(printBlock!.body).toContain(".tonal-tile");
    expect(printBlock!.body).toContain(".sanctuary-card");
    expect(printBlock!.body).toContain(".sanctuary-subcard");

    const tokenBlocks = parseCssBlocks(readCss("tokens.css"));
    const accentBlocks = parseCssBlocks(readCss("accents.css"));
    const lightBase = parseDeclarations(tokenBlocks.find((b) => b.selector === "html.light")!.body);
    const printInnerBlocks = parseCssBlocks(printBlock!.body);
    const whitePaper = toOpaqueRgb("#ffffff");

    for (const themeClass of ["dark", "light"] as const) {
      for (const accent of ALL_ACCENTS) {
        const printTokens = resolveCascadedHtmlTokens(
          [...tokenBlocks, ...accentBlocks, ...printInnerBlocks],
          { themeClass, accent }
        );
        expect(
          printTokens.get("--pd-color-accent"),
          `print ${themeClass} ${accent}: --pd-color-accent must preserve signature hue`
        ).toBe(`var(--pd-color-${accent})`);
        expect(
          printTokens.get("--pd-color-accent-bright"),
          `print ${themeClass} ${accent}: --pd-color-accent-bright must preserve signature hue`
        ).toBe(`var(--pd-color-${accent}-bright)`);

        const resolvedBase = resolveCssToken("--pd-color-accent", printTokens);
        const resolvedBright = resolveCssToken("--pd-color-accent-bright", printTokens);
        expect(resolvedBase).toBe(lightBase.get(`--pd-color-${accent}`));
        expect(resolvedBright).toBe(lightBase.get(`--pd-color-${accent}-bright`));

        const accentBase = toOpaqueRgb(resolvedBase);
        const accentBright = toOpaqueRgb(resolvedBright);
        const accentSoft = toOpaqueRgb(
          resolveCssToken("--pd-color-accent-soft", printTokens),
          whitePaper
        );
        const onAccent = toOpaqueRgb(resolveCssToken("--pd-color-on-accent", printTokens));
        const chartAxis = toOpaqueRgb(resolveCssToken("--pd-color-chart-axis", printTokens));

        expect(
          contrastRatio(accentBase, whitePaper),
          `print ${themeClass} ${accent}: --pd-color-accent on #ffffff`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(accentBright, whitePaper),
          `print ${themeClass} ${accent}: --pd-color-accent-bright on #ffffff`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(accentBright, accentSoft),
          `print ${themeClass} ${accent}: --pd-color-accent-bright on accent-soft over #ffffff`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(onAccent, accentBase),
          `print ${themeClass} ${accent}: --pd-color-on-accent on accent`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(chartAxis, whitePaper),
          `print ${themeClass} ${accent}: --pd-color-chart-axis on #ffffff`
        ).toBeGreaterThanOrEqual(4.5);
      }
    }

    const defaultPrintTokens = resolveCascadedHtmlTokens([...tokenBlocks, ...printInnerBlocks], {
      themeClass: "dark",
    });
    for (const hue of ALL_MINERAL_HUES) {
      const baseRgb = toOpaqueRgb(resolveCssToken(`--pd-color-${hue}`, defaultPrintTokens));
      const brightRgb = toOpaqueRgb(
        resolveCssToken(`--pd-color-${hue}-bright`, defaultPrintTokens)
      );
      expect(
        contrastRatio(baseRgb, whitePaper),
        `print dark: --pd-color-${hue} on #ffffff`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(brightRgb, whitePaper),
        `print dark: --pd-color-${hue}-bright on #ffffff`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});
