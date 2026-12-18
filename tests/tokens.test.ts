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

const FOUR_SURFACES = [
  "--pd-color-bg",
  "--pd-color-surface",
  "--pd-color-surface-calm",
  "--pd-color-surface-elevated",
] as const;

describe("@apadgett/design package integrity", () => {
  it("exports all documented CSS, JS, and Newsreader + Plus Jakarta Sans font files on disk", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
    for (const [key, target] of Object.entries(pkg.exports)) {
      if (key.includes("*")) continue;
      const rel = typeof target === "string" ? target : (target as { default: string }).default;
      expect(fs.existsSync(path.join(rootDir, rel)), `Missing export target ${rel}`).toBe(true);
    }

    const fontFiles = fs
      .readdirSync(path.join(rootDir, "fonts"))
      .filter((f) => f.endsWith(".woff2"));
    expect(fontFiles.length).toBeGreaterThanOrEqual(6);
    for (const file of fontFiles) {
      const size = fs.statSync(path.join(rootDir, "fonts", file)).size;
      expect(size, `${file} must be >= 8KB to avoid Vite data-URL inlining`).toBeGreaterThanOrEqual(
        8192
      );
      expect(file.toLowerCase()).not.toContain("fraunces");
    }

    const tokensCss = readCss("tokens.css");
    expect(tokensCss).toContain('"Newsreader Variable"');
    expect(tokensCss).not.toMatch(/fraunces/i);

    const fontsCss = readCss("fonts.css");
    expect(fontsCss).toContain('font-family: "Newsreader Variable"');
    expect(fontsCss).toContain('font-family: "Plus Jakarta Sans Variable"');
    expect(fontsCss).not.toMatch(/fraunces/i);

    const referencedFonts = [...fontsCss.matchAll(/url\("\.\.\/\.\.\/fonts\/([^"]+\.woff2)"\)/g)]
      .map((m) => m[1])
      .filter((file): file is string => typeof file === "string");
    expect(referencedFonts.length).toBeGreaterThanOrEqual(6);
    for (const file of referencedFonts) {
      expect(fs.existsSync(path.join(rootDir, "fonts", file)), `Missing font ${file}`).toBe(true);
    }
  });

  it("maintains Dark/Light token parity and 100% Tailwind @theme inline coverage", () => {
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

    // Every non-alias themeable --pd-* token in dark must have a light override, and no stray light tokens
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

    // Verify 100% --pd-color-* <-> plain-CSS --color-* <-> Tailwind @theme inline parity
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
      // Keep [data-accent="<id>"] final before `{` for downstream consumer regexes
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

      // 1. <html class="dark" data-accent="...">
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

      // 2. <html data-accent="..."> (SSR / pre-JS, no theme class)
      const ssrResolved = resolveCascadedHtmlTokens(combinedBlocks, { accent });
      expect(ssrResolved.get("--pd-color-accent")).toBe(`var(--pd-color-${accent})`);
      expect(resolveCssToken("--pd-color-accent", ssrResolved)).toBe(
        darkBase.get(`--pd-color-${accent}`)
      );

      // 3. <html class="light" data-accent="...">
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

  it("enforces WCAG 2.1 AA contrast (>= 4.5:1) from real tokens.css across all 9 mineral hues and 4 surfaces", () => {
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
      const surface = toOpaqueRgb(resolveCssToken("--pd-color-surface", tokens));
      const text = toOpaqueRgb(resolveCssToken("--pd-color-text", tokens));

      // Primary text on page canvas must meet high-contrast editorial floor
      expect(contrastRatio(text, bg), `${name}: text on bg`).toBeGreaterThanOrEqual(14);

      // Text hierarchy across all 4 surfaces
      for (const surfaceToken of FOUR_SURFACES) {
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

      // Chart axis legibility on canvas, surface, and calm surface
      const chartAxis = toOpaqueRgb(resolveCssToken("--pd-color-chart-axis", tokens));
      for (const surfTok of ["--pd-color-bg", "--pd-color-surface", "--pd-color-surface-calm"]) {
        const surfRgb = toOpaqueRgb(resolveCssToken(surfTok, tokens));
        expect(
          contrastRatio(chartAxis, surfRgb),
          `${name}: chart-axis on ${surfTok}`
        ).toBeGreaterThanOrEqual(4.5);
      }

      // Default accent checks
      const defaultAccent = toOpaqueRgb(resolveCssToken("--pd-color-accent", tokens));
      const defaultOnAccent = toOpaqueRgb(resolveCssToken("--pd-color-on-accent", tokens));
      expect(
        contrastRatio(defaultOnAccent, defaultAccent),
        `${name}: on-accent on accent`
      ).toBeGreaterThanOrEqual(4.5);

      // All 9 mineral hues: on-color button, hue on bg/surface, and *-bright on alpha-composited *-soft across all 4 surfaces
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
          contrastRatio(baseColor, bg),
          `${name}: --pd-color-${hue} on bg`
        ).toBeGreaterThanOrEqual(4.5);

        expect(
          contrastRatio(baseColor, surface),
          `${name}: --pd-color-${hue} on surface`
        ).toBeGreaterThanOrEqual(4.5);

        for (const surfTok of FOUR_SURFACES) {
          const surfRgb = toOpaqueRgb(resolveCssToken(surfTok, tokens));
          const compositedSoft = toOpaqueRgb(softRaw, surfRgb);
          expect(
            contrastRatio(brightColor, compositedSoft),
            `${name}: --pd-color-${hue}-bright on ${hue}-soft over ${surfTok}`
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it("enforces tonal, skeleton, AA soft-pill, focus-visible, reduced-motion, and print invariants", () => {
    const primitivesCss = readCss("primitives.css");
    const baseCss = readCss("base.css");

    // Tonal & mobile primitives
    expect(primitivesCss).toContain(".tonal-panel");
    expect(primitivesCss).toContain(".tonal-tile");
    expect(primitivesCss).toContain(".scroll-strip");
    expect(primitivesCss).toContain(".bleed-mobile");
    expect(primitivesCss).toContain(".safe-pt");
    expect(primitivesCss).toContain(".safe-pb");
    expect(primitivesCss).toContain(".safe-pb-bare");
    expect(primitivesCss).toContain("min-height: 44px");

    // Skeleton shimmer keyframes & borderless transparent-stop rules
    expect(primitivesCss).toContain("@keyframes pdShimmer");
    const primitiveTopBlocks = parseCssBlocks(primitivesCss);
    const componentsLayer = primitiveTopBlocks.find((b) => b.selector === "@layer components");
    expect(componentsLayer).toBeDefined();
    const componentBlocks = parseCssBlocks(componentsLayer!.body);

    const skeletonShared = componentBlocks.find(
      (b) =>
        b.selector.includes(".skeleton") &&
        b.selector.includes(".skeleton-text") &&
        b.selector.includes(".skeleton-circle")
    );
    expect(
      skeletonShared,
      "Missing shared .skeleton/.skeleton-text/.skeleton-circle rule"
    ).toBeDefined();
    const skeletonDecls = parseDeclarations(skeletonShared!.body);
    expect(skeletonDecls.get("border")).toBe("0");
    expect(skeletonDecls.get("background-color")).toBe("var(--pd-color-skeleton)");
    expect(skeletonDecls.get("background-image")).toContain("transparent 0%");
    expect(skeletonDecls.get("background-image")).toContain("var(--pd-color-skeleton-shine) 50%");
    expect(skeletonDecls.get("background-image")).toContain("transparent 100%");

    // All 10 soft pills must pair *-soft background with *-bright foreground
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

    // base.css :focus-visible preserves native radius (no border-radius override)
    const baseTopBlocks = parseCssBlocks(baseCss);
    const baseLayer = baseTopBlocks.find((b) => b.selector === "@layer base");
    expect(baseLayer).toBeDefined();
    const baseFocus = parseCssBlocks(baseLayer!.body).find((b) => b.selector === ":focus-visible");
    expect(baseFocus).toBeDefined();
    const baseFocusDecls = parseDeclarations(baseFocus!.body);
    expect(baseFocusDecls.get("outline")).toContain("var(--pd-color-accent)");
    expect(baseFocusDecls.get("outline-offset")).toBe("2px");
    expect(baseFocusDecls.has("border-radius")).toBe(false);

    // Unlayered prefers-reduced-motion in base.css and primitives.css
    const baseReduced = baseTopBlocks.find(
      (b) => b.selector === "@media (prefers-reduced-motion: reduce)"
    );
    expect(baseReduced).toBeDefined();
    expect(baseReduced!.body).toContain("scroll-behavior: auto");

    const primReduced = primitiveTopBlocks.find(
      (b) => b.selector === "@media (prefers-reduced-motion: reduce)"
    );
    expect(primReduced).toBeDefined();
    expect(primReduced!.body).toContain(".skeleton");
    expect(primReduced!.body).toContain("animation: none");
    expect(primReduced!.body).toContain("background-image: none");
    expect(primReduced!.body).toContain(".animate-fade-slide-in");
    expect(primReduced!.body).toContain("transform: none");

    // @media print covers .tonal-panel and .tonal-tile
    const printBlock = primitiveTopBlocks.find((b) => b.selector === "@media print");
    expect(printBlock).toBeDefined();
    expect(printBlock!.body).toContain(".tonal-panel");
    expect(printBlock!.body).toContain(".tonal-tile");
  });
});
