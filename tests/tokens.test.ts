import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexToRgb(hexA));
  const l2 = relativeLuminance(hexToRgb(hexB));
  const [bright, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (bright + 0.05) / (dark + 0.05);
}

describe("@apadgett/design package integrity", () => {
  it("exports all documented CSS, JS, and font files on disk", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
    for (const [key, target] of Object.entries(pkg.exports)) {
      if (key.includes("*")) continue;
      const rel = typeof target === "string" ? target : (target as { default: string }).default;
      expect(fs.existsSync(path.join(rootDir, rel)), `Missing export target ${rel}`).toBe(true);
    }

    const fontFiles = fs.readdirSync(path.join(rootDir, "fonts")).filter((f) => f.endsWith(".woff2"));
    expect(fontFiles.length).toBeGreaterThanOrEqual(6);
    for (const file of fontFiles) {
      const size = fs.statSync(path.join(rootDir, "fonts", file)).size;
      expect(size, `${file} must be >= 8KB to avoid Vite data-URL inlining`).toBeGreaterThanOrEqual(8192);
    }

    const tokensCss = fs.readFileSync(path.join(rootDir, "src", "css", "tokens.css"), "utf8");
    expect(tokensCss).toContain('"Newsreader Variable"');

    const fontsCss = fs.readFileSync(path.join(rootDir, "src", "css", "fonts.css"), "utf8");
    expect(fontsCss).toContain('font-family: "Newsreader Variable"');
    const referencedFonts = [...fontsCss.matchAll(/url\("\.\.\/\.\.\/fonts\/([^"]+\.woff2)"\)/g)]
      .map((m) => m[1])
      .filter((file): file is string => typeof file === "string");
    expect(referencedFonts.length).toBeGreaterThanOrEqual(6);
    for (const file of referencedFonts) {
      expect(fs.existsSync(path.join(rootDir, "fonts", file)), `Missing font ${file}`).toBe(true);
    }
  });

  it("maintains WCAG AA contrast (>= 4.5:1) for primary text and accent button pairings", () => {
    // Dark theme text & accents
    expect(contrastRatio("#edf0f5", "#0d1016")).toBeGreaterThanOrEqual(14);
    expect(contrastRatio("#b6bfce", "#151922")).toBeGreaterThanOrEqual(8);
    expect(contrastRatio("#8e99ad", "#151922")).toBeGreaterThanOrEqual(5.5);

    const darkButtons: Array<[string, string]> = [
      ["#071520", "#7bbbe3"], // blue
      ["#071a12", "#58a484"], // sage
      ["#1a0d17", "#b87aa8"], // plum
      ["#061816", "#6ec2b9"], // teal
      ["#1c0c06", "#d88464"], // terracotta
      ["#09131d", "#6aa0cc"], // cerulean
      ["#1c1205", "#dfb267"], // amber
      ["#120d22", "#afa2e8"], // violet
    ];
    for (const [fg, bg] of darkButtons) {
      expect(contrastRatio(fg, bg), `Dark button ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }

    // Light theme text & accents
    expect(contrastRatio("#1c1e22", "#f6f4ef")).toBeGreaterThanOrEqual(14);
    expect(contrastRatio("#474c54", "#fcfbf9")).toBeGreaterThanOrEqual(7);
    expect(contrastRatio("#5d626b", "#fcfbf9")).toBeGreaterThanOrEqual(5.5);

    const lightButtons: Array<[string, string]> = [
      ["#fcfbf9", "#276084"], // blue
      ["#fcfbf9", "#376a54"], // sage
      ["#fcfbf9", "#6b3a5e"], // plum
      ["#fcfbf9", "#1d605d"], // teal
      ["#fcfbf9", "#a85134"], // terracotta
      ["#fafaf8", "#2f6b99"], // cerulean
      ["#fcfbf9", "#7a4d10"], // amber
      ["#fcfbf9", "#5c4a97"], // violet
    ];
    for (const [fg, bg] of lightButtons) {
      expect(contrastRatio(fg, bg), `Light button ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("provides minimal-border tonal primitives and >=44px mobile button touch targets", () => {
    const css = fs.readFileSync(path.join(rootDir, "src", "css", "primitives.css"), "utf8");
    expect(css).toContain(".tonal-panel");
    expect(css).toContain(".tonal-tile");
    expect(css).toContain(".scroll-strip");
    expect(css).toContain(".bleed-mobile");
    expect(css).toContain(".safe-pb");
    expect(css).toContain("min-height: 44px");
  });
});
