import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_ACCENTS, ALL_MINERAL_HUES } from "../src/tokens";
import { FLAGSHIP_APP_ACCENTS } from "../src/tokens.source";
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
  "--pd-color-surface-sunken",
  "--pd-color-surface-panel",
  "--pd-color-surface",
  "--pd-color-surface-calm",
  "--pd-color-surface-raised",
  "--pd-color-surface-elevated",
  "--pd-color-surface-sheet",
  "--pd-color-surface-hover",
] as const;

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function relativeLuminance(rgb: {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}): number {
  const toLin = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(rgb.r) + 0.7152 * toLin(rgb.g) + 0.0722 * toLin(rgb.b);
}

function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

describe("@apadgett/design v2.0 package & token integrity", () => {
  it("exports all CSS, Vite, JS, wildcard subpaths, and 12 Newsreader + Plus Jakarta Sans (normal + italic) font files", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8")) as {
      version: string;
      exports: Record<string, string | { default: string; types?: string; solid?: string }>;
    };
    expect(pkg.version).toBe("2.0.1");

    for (const [key, target] of Object.entries(pkg.exports)) {
      const rel = typeof target === "string" ? target : target.default;
      if (!key.includes("*")) {
        expect(fs.existsSync(path.join(rootDir, rel)), `Missing export target ${rel}`).toBe(true);
        continue;
      }

      const [prefix, suffix] = rel.split("*");
      const dir = path.join(rootDir, prefix ?? "");
      expect(fs.existsSync(dir), `Missing wildcard export dir ${dir}`).toBe(true);
      const matches = fs
        .readdirSync(dir)
        .filter(
          (name) => name.endsWith(suffix ?? "") && fs.statSync(path.join(dir, name)).isFile()
        );
      expect(matches.length, `Wildcard export "${key}" matched 0 files`).toBeGreaterThan(0);
    }

    for (const subpath of [
      "./all.css",
      "./vite",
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
    expect(fontFiles.length).toBeGreaterThanOrEqual(12);
    expect(fontFiles).toContain("plus-jakarta-sans-latin-italic.woff2");
    expect(fontFiles).toContain("plus-jakarta-sans-latin-ext-italic.woff2");
    expect(fontFiles).toContain("plus-jakarta-sans-vietnamese-italic.woff2");

    for (const file of fontFiles) {
      const size = fs.statSync(path.join(rootDir, "fonts", file)).size;
      expect(size, `${file} must be >= 8KB to avoid Vite data-URL inlining`).toBeGreaterThanOrEqual(
        8192
      );
    }

    const fontsCss = readCss("fonts.css");
    const fontBlocks = parseCssBlocks(fontsCss).filter((b) => b.selector === "@font-face");
    const fallbackBlocks = fontBlocks.filter((b) =>
      (parseDeclarations(b.body).get("font-family") ?? "").includes("Fallback")
    );
    expect(fallbackBlocks.length).toBeGreaterThanOrEqual(4);
    for (const block of fallbackBlocks) {
      const decls = parseDeclarations(block.body);
      expect(decls.has("size-adjust")).toBe(true);
      expect(decls.has("ascent-override")).toBe(true);
      expect(decls.has("descent-override")).toBe(true);
      expect(decls.has("line-gap-override")).toBe(true);
    }

    const referencedFonts = [...fontsCss.matchAll(/url\("\.\.\/\.\.\/fonts\/([^"]+\.woff2)"\)/g)]
      .map((m) => m[1])
      .filter((file): file is string => typeof file === "string");
    expect(referencedFonts.length).toBeGreaterThanOrEqual(12);
    for (const file of referencedFonts) {
      expect(fs.existsSync(path.join(rootDir, "fonts", file)), `Missing font ${file}`).toBe(true);
    }
  });

  it("maintains Dark/Light token parity, architectural scales, and 100% Tailwind @theme inline coverage", () => {
    const tokenBlocks = parseCssBlocks(readCss("tokens.css"));
    const darkBlock = tokenBlocks.find((b) => b.selector === ":root, html.dark");
    const lightBlock = tokenBlocks.find((b) => b.selector === "html.light");
    expect(darkBlock).toBeDefined();
    expect(lightBlock).toBeDefined();

    const darkDecls = parseDeclarations(darkBlock!.body);
    const lightDecls = parseDeclarations(lightBlock!.body);

    // Explicit v2.0 architectural scales exist
    for (const required of [
      "--pd-color-surface-sunken",
      "--pd-color-surface-panel",
      "--pd-color-surface-raised",
      "--pd-color-accent-solid",
      "--pd-color-accent-ink",
      "--pd-color-on-accent-solid",
      "--pd-radius-card",
      "--pd-radius-tile",
      "--pd-radius-control",
      "--pd-text-display",
      "--pd-text-micro",
      "--pd-tracking-display",
      "--pd-space-4",
      "--pd-duration-fast",
      "--pd-ease-out",
      "--pd-shadow-raised",
    ]) {
      expect(darkDecls.has(required), `Missing token ${required}`).toBe(true);
    }

    const nonThemeablePrefixes = [
      "--pd-font-",
      "--pd-text-",
      "--pd-leading-",
      "--pd-tracking-",
      "--pd-space-",
      "--pd-radius-",
      "--pd-duration-",
      "--pd-ease-",
    ];

    for (const [key, val] of darkDecls) {
      if (!key.startsWith("--pd-")) continue;
      if (nonThemeablePrefixes.some((p) => key.startsWith(p))) continue;
      if (/^var\(--pd-/.test(val)) continue;
      expect(lightDecls.has(key), `html.light missing override for ${key}`).toBe(true);
    }

    for (const key of lightDecls.keys()) {
      if (!key.startsWith("--pd-")) continue;
      expect(darkDecls.has(key), `Stray html.light token missing from dark: ${key}`).toBe(true);
    }

    const tailwindBlocks = parseCssBlocks(readCss("tailwind.css"));
    const themeInline = tailwindBlocks.find((b) => b.selector === "@theme inline");
    expect(themeInline).toBeDefined();
    const themeDecls = parseDeclarations(themeInline!.body);

    const pdColorKeys = [...darkDecls.keys()].filter((k) => k.startsWith("--pd-color-"));
    expect(pdColorKeys.length).toBeGreaterThanOrEqual(90);

    for (const pdKey of pdColorKeys) {
      const publicKey = pdKey.replace(/^--pd-/, "--");
      expect(darkDecls.get(publicKey)).toBe(`var(${pdKey})`);
      expect(themeDecls.get(publicKey)).toBe(`var(${pdKey})`);
    }

    for (const shadowKey of [
      "--shadow-raised",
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

  it("enforces 4-tier elevation polarity in Light & Dark modes, Warm Obsidian dark surfaces, and calm Mineral Blue hue invariants", () => {
    const tokenBlocks = parseCssBlocks(readCss("tokens.css"));
    const darkDecls = parseDeclarations(
      tokenBlocks.find((b) => b.selector === ":root, html.dark")!.body
    );
    const lightOverrides = parseDeclarations(
      tokenBlocks.find((b) => b.selector === "html.light")!.body
    );
    const lightDecls = new Map<string, string>([...darkDecls, ...lightOverrides]);

    // Light mode: strictly monotonic elevation (sunken < calm < bg < panel < raised = #ffffff)
    const lightLum = (tok: string) =>
      relativeLuminance(toOpaqueRgb(resolveCssToken(tok, lightDecls)));
    expect(lightLum("--pd-color-surface-sunken")).toBeLessThan(lightLum("--pd-color-surface-calm"));
    expect(lightLum("--pd-color-surface-calm")).toBeLessThan(lightLum("--pd-color-bg"));
    expect(lightLum("--pd-color-bg")).toBeLessThan(lightLum("--pd-color-surface-panel"));
    expect(lightLum("--pd-color-surface-panel")).toBeLessThan(
      lightLum("--pd-color-surface-raised")
    );
    expect(resolveCssToken("--pd-color-surface-raised", lightDecls)).toBe("#ffffff");

    // Dark mode: strictly monotonic elevation (sunken < bg < panel < calm < raised < hover)
    const darkLum = (tok: string) =>
      relativeLuminance(toOpaqueRgb(resolveCssToken(tok, darkDecls)));
    expect(darkLum("--pd-color-surface-sunken")).toBeLessThan(darkLum("--pd-color-bg"));
    expect(darkLum("--pd-color-bg")).toBeLessThan(darkLum("--pd-color-surface-panel"));
    expect(darkLum("--pd-color-surface-panel")).toBeLessThan(darkLum("--pd-color-surface-calm"));
    expect(darkLum("--pd-color-surface-calm")).toBeLessThan(darkLum("--pd-color-surface-raised"));
    expect(darkLum("--pd-color-surface-raised")).toBeLessThan(darkLum("--pd-color-surface-hover"));

    // Dark surfaces are refined low-chroma Warm Obsidian (saturation <= 15%, warm hue, not cold 220° slate)
    for (const surf of [
      "--pd-color-bg",
      "--pd-color-surface-panel",
      "--pd-color-surface-raised",
      "--pd-color-surface-hover",
    ]) {
      const rgb = toOpaqueRgb(resolveCssToken(surf, darkDecls));
      const [h, s] = rgbToHsl(rgb.r, rgb.g, rgb.b);
      expect(s, `${surf} saturation`).toBeLessThanOrEqual(15);
      expect(h < 60 || h > 330, `${surf} hue ${h}° should be warm obsidian, not cold slate`).toBe(
        true
      );
    }

    // Calm coastal Mineral Blue (~203°) sits adjacent to Glacial Cerulean (~194°); all other flagship pairs remain >= 30° apart
    for (const [mode, decls] of [
      ["dark", darkDecls],
      ["light", lightDecls],
    ] as const) {
      const blueRgb = toOpaqueRgb(resolveCssToken("--pd-color-blue-solid", decls));
      const [blueHue] = rgbToHsl(blueRgb.r, blueRgb.g, blueRgb.b);
      expect(blueHue, `${mode}: Mineral Blue hue`).toBeGreaterThanOrEqual(195);
      expect(blueHue, `${mode}: Mineral Blue hue`).toBeLessThanOrEqual(215);

      for (let i = 0; i < FLAGSHIP_APP_ACCENTS.length; i++) {
        for (let j = i + 1; j < FLAGSHIP_APP_ACCENTS.length; j++) {
          const a = FLAGSHIP_APP_ACCENTS[i]!;
          const b = FLAGSHIP_APP_ACCENTS[j]!;
          const isBlueCeruleanPair =
            (a === "blue" && b === "cerulean") || (a === "cerulean" && b === "blue");
          if (isBlueCeruleanPair) continue;
          const rgbA = toOpaqueRgb(resolveCssToken(`--pd-color-${a}-solid`, decls));
          const rgbB = toOpaqueRgb(resolveCssToken(`--pd-color-${b}-solid`, decls));
          const [hueA] = rgbToHsl(rgbA.r, rgbA.g, rgbA.b);
          const [hueB] = rgbToHsl(rgbB.r, rgbB.g, rgbB.b);
          expect(
            hueDistance(hueA, hueB),
            `${mode}: hue distance between ${a} (${hueA.toFixed(1)}°) and ${b} (${hueB.toFixed(1)}°)`
          ).toBeGreaterThanOrEqual(30);
        }
      }
      // indigo remains an exact alias for calm Mineral Blue
      expect(resolveCssToken("--pd-color-blue-solid", decls)).toBe(
        resolveCssToken("--pd-color-indigo-solid", decls)
      );
      expect(resolveCssToken("--pd-color-blue-ink", decls)).toBe(
        resolveCssToken("--pd-color-indigo-ink", decls)
      );
    }
  });

  it("defines all accent presets with Dark/Light specificity selectors and dual-role variables", () => {
    const accentBlocks = parseCssBlocks(readCss("accents.css"));
    const tokenBlocks = parseCssBlocks(readCss("tokens.css"));
    const combinedBlocks = [...tokenBlocks, ...accentBlocks];
    const darkBase = parseDeclarations(
      tokenBlocks.find((b) => b.selector === ":root, html.dark")!.body
    );
    const lightOverrides = parseDeclarations(
      tokenBlocks.find((b) => b.selector === "html.light")!.body
    );
    const lightBase = new Map<string, string>([...darkBase, ...lightOverrides]);

    for (const accent of ALL_ACCENTS) {
      const darkResolved = resolveCascadedHtmlTokens(combinedBlocks, {
        themeClass: "dark",
        accent,
      });
      expect(resolveCssToken("--pd-color-accent-solid", darkResolved)).toBe(
        resolveCssToken(`--pd-color-${accent}-solid`, darkBase)
      );
      expect(resolveCssToken("--pd-color-accent-ink", darkResolved)).toBe(
        resolveCssToken(`--pd-color-${accent}-ink`, darkBase)
      );

      const lightResolved = resolveCascadedHtmlTokens(combinedBlocks, {
        themeClass: "light",
        accent,
      });
      expect(resolveCssToken("--pd-color-bg", lightResolved)).toBe("#f5f3ee");
      expect(resolveCssToken("--pd-color-accent-solid", lightResolved)).toBe(
        resolveCssToken(`--pd-color-${accent}-solid`, lightBase)
      );
      expect(resolveCssToken("--pd-color-accent-ink", lightResolved)).toBe(
        resolveCssToken(`--pd-color-${accent}-ink`, lightBase)
      );
    }
  });

  it("enforces WCAG 2.1 AA contrast across dual-role solid + ink minerals and all opaque surfaces", () => {
    const tokenBlocks = parseCssBlocks(readCss("tokens.css"));
    const darkDecls = parseDeclarations(
      tokenBlocks.find((b) => b.selector === ":root, html.dark")!.body
    );
    const lightOverrides = parseDeclarations(
      tokenBlocks.find((b) => b.selector === "html.light")!.body
    );
    const lightDecls = new Map<string, string>([...darkDecls, ...lightOverrides]);

    for (const [name, tokens] of [
      ["dark", darkDecls],
      ["light", lightDecls],
    ] as const) {
      const bg = toOpaqueRgb(resolveCssToken("--pd-color-bg", tokens));
      const panel = toOpaqueRgb(resolveCssToken("--pd-color-surface-panel", tokens));
      const text = toOpaqueRgb(resolveCssToken("--pd-color-text", tokens));

      expect(contrastRatio(text, bg), `${name}: text on bg`).toBeGreaterThanOrEqual(14);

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

      const chartAxis = toOpaqueRgb(resolveCssToken("--pd-color-chart-axis", tokens));
      for (const surfTok of [
        "--pd-color-bg",
        "--pd-color-surface-sunken",
        "--pd-color-surface-panel",
        "--pd-color-surface-raised",
        "--pd-color-surface-calm",
      ]) {
        const surfRgb = toOpaqueRgb(resolveCssToken(surfTok, tokens));
        expect(
          contrastRatio(chartAxis, surfRgb),
          `${name}: chart-axis on ${surfTok}`
        ).toBeGreaterThanOrEqual(4.5);
      }

      for (const hue of ALL_MINERAL_HUES) {
        const solidColor = toOpaqueRgb(resolveCssToken(`--pd-color-${hue}-solid`, tokens));
        const solidHoverColor = toOpaqueRgb(
          resolveCssToken(`--pd-color-${hue}-solid-hover`, tokens)
        );
        const inkColor = toOpaqueRgb(resolveCssToken(`--pd-color-${hue}-ink`, tokens));
        const brightColor = toOpaqueRgb(resolveCssToken(`--pd-color-${hue}-bright`, tokens));
        const softRaw = resolveCssToken(`--pd-color-${hue}-soft`, tokens);
        const onSuffix = hue === "rose" ? "danger" : hue;
        const onSolid = toOpaqueRgb(resolveCssToken(`--pd-color-on-${onSuffix}-solid`, tokens));
        const onInk = toOpaqueRgb(resolveCssToken(`--pd-color-on-${onSuffix}`, tokens));

        expect(
          contrastRatio(onSolid, solidColor),
          `${name}: on-${onSuffix}-solid on ${hue}-solid`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(onSolid, solidHoverColor),
          `${name}: on-${onSuffix}-solid on ${hue}-solid-hover`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(solidColor, bg),
          `${name}: ${hue}-solid graphical contrast on bg`
        ).toBeGreaterThanOrEqual(3.0);
        expect(
          contrastRatio(solidColor, panel),
          `${name}: ${hue}-solid graphical contrast on surface-panel`
        ).toBeGreaterThanOrEqual(3.0);
        expect(
          contrastRatio(onInk, inkColor),
          `${name}: on-${onSuffix} on ${hue}-ink`
        ).toBeGreaterThanOrEqual(4.5);

        for (const surfTok of ALL_OPAQUE_SURFACES) {
          const surfRgb = toOpaqueRgb(resolveCssToken(surfTok, tokens));
          expect(
            contrastRatio(inkColor, surfRgb),
            `${name}: ${hue}-ink on ${surfTok}`
          ).toBeGreaterThanOrEqual(4.5);

          const compositedSoft = toOpaqueRgb(softRaw, surfRgb);
          expect(
            contrastRatio(brightColor, compositedSoft),
            `${name}: ${hue}-bright on ${hue}-soft over ${surfTok}`
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it("enforces 3 canonical surface primitives, typography utilities, motion, reduced-motion, and print invariants", () => {
    const allCss = readCss("all.css");
    const primitivesCss = readCss("primitives.css");
    const motionPrintCss = readCss("motion-print.css");
    const baseCss = readCss("base.css");

    expect(allCss).toContain('@import "./fonts.css";');
    expect(allCss).toContain('@import "./tailwind.css";');
    expect(allCss).toContain('@import "./base.css";');
    expect(allCss).toContain('@import "./primitives.css";');

    expect(primitivesCss).toContain(".surface-hero");
    expect(primitivesCss).toContain(".surface-panel");
    expect(primitivesCss).toContain(".surface-tile");
    expect(primitivesCss).toContain(".tonal-panel");
    expect(primitivesCss).toContain(".tonal-tile");
    expect(primitivesCss).not.toContain(".sanctuary-card");
    expect(primitivesCss).not.toContain(".sanctuary-subcard");
    expect(primitivesCss).not.toContain(".reflection-card");

    expect(baseCss).toContain("font-optical-sizing: auto;");
    expect(baseCss).toContain(".label-micro");

    expect(motionPrintCss).toContain("@starting-style");
    expect(motionPrintCss).toContain("@keyframes pdToastIn");
    expect(motionPrintCss).toContain("@keyframes pdToastOut");
    expect(motionPrintCss).toContain("@keyframes pdSheetIn");

    const tokenBlocks = parseCssBlocks(readCss("tokens.css"));
    const accentBlocks = parseCssBlocks(readCss("accents.css"));
    const motionPrintBlocks = parseCssBlocks(motionPrintCss);
    const printBlock = motionPrintBlocks.find((b) => b.selector === "@media print");
    expect(printBlock).toBeDefined();
    const printInnerBlocks = parseCssBlocks(printBlock!.body);
    const whitePaper = toOpaqueRgb("#ffffff");

    for (const themeClass of ["dark", "light"] as const) {
      for (const accent of ALL_ACCENTS) {
        const printTokens = resolveCascadedHtmlTokens(
          [...tokenBlocks, ...accentBlocks, ...printInnerBlocks],
          { themeClass, accent }
        );
        const inkRgb = toOpaqueRgb(resolveCssToken("--pd-color-accent-ink", printTokens));
        const brightRgb = toOpaqueRgb(resolveCssToken("--pd-color-accent-bright", printTokens));
        const softRgb = toOpaqueRgb(
          resolveCssToken("--pd-color-accent-soft", printTokens),
          whitePaper
        );
        const solidRgb = toOpaqueRgb(resolveCssToken("--pd-color-accent-solid", printTokens));
        const onSolidRgb = toOpaqueRgb(resolveCssToken("--pd-color-on-accent-solid", printTokens));

        expect(contrastRatio(inkRgb, whitePaper)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(brightRgb, softRgb)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(onSolidRgb, solidRgb)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
