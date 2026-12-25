import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cleanup, fireEvent, render, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmptyState, resetSheetScrollLockForTests, Sheet } from "../src/solid/index";

vi.mock("../preview/preview.css", () => ({}));

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readFile = (rel: string) => fs.readFileSync(path.join(rootDir, rel), "utf8");
const previewHtml = readFile("preview/index.html");
const previewHeaders = readFile("preview/public/_headers");
const wranglerConfig = readFile("wrangler.jsonc");
const themeInitJs = readFile("src/theme-init.js");

function resetDom(): void {
  window.localStorage.clear();
  document.body.innerHTML = "";
  document.body.style.overflow = "";
  document.documentElement.className = "";
  for (const a of ["data-theme", "data-theme-preference", "data-accent"]) {
    document.documentElement.removeAttribute(a);
  }
}

async function mountPreview() {
  vi.resetModules();
  resetDom();
  document.documentElement.setAttribute("data-accent", "indigo");
  document.body.innerHTML = '<div id="app"></div>';
  const [{ flush: flushPreview }] = await Promise.all([
    import("solid-js"),
    import("../preview/main"),
  ]);
  flushPreview();
  const app = document.getElementById("app")!;
  const click = (name: string | RegExp, scope: HTMLElement = app) => {
    const btn = within(scope).getByRole("button", { name });
    fireEvent.click(btn);
    flushPreview();
    return btn;
  };
  return { app, flushPreview, click };
}

afterEach(() => {
  cleanup();
  resetSheetScrollLockForTests();
  resetDom();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Behavioral anti-clutter & strict-CSP invariants", () => {
  it("Sheet without subtitle and EmptyState without description emit zero empty <p> elements", () => {
    for (const emptyOpt of [undefined, ""] as const) {
      const view = render(() => (
        <>
          <Sheet open={true} onClose={() => {}} title="Clean Sheet" subtitle={emptyOpt}>
            <div>Body</div>
          </Sheet>
          <EmptyState title="No saved views yet" description={emptyOpt} />
        </>
      ));
      flush();
      expect(view.container.querySelector("dialog")).toBeTruthy();
      expect(view.getByText("Clean Sheet")).toBeTruthy();
      expect(view.getByText("No saved views yet")).toBeTruthy();
      expect(view.container.querySelectorAll("p")).toHaveLength(0);
      view.unmount();
      flush();
    }
  });

  it("keeps src/theme-init.js, preview/index.html, _headers, and wrangler.jsonc strict-CSP and deploy-ready", () => {
    expect(themeInitJs).not.toMatch(/\b(import|require)\b/);
    expect(themeInitJs).not.toMatch(
      /\b(eval|Function|innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/
    );
    expect(themeInitJs).toContain("data-storage-key");
    expect(themeInitJs).toContain("data-theme");

    expect(previewHtml).not.toMatch(
      /Warm Midnight Sanctuary|Alabaster Linen|Warm Alabaster|Stone Linen/i
    );
    expect(previewHtml).not.toMatch(/<style\b|style\s*=/i);
    expect(previewHtml).toContain('property="og:title"');
    expect(previewHtml).toContain('name="twitter:card"');
    expect(previewHtml).toContain('href="/favicon.svg"');

    expect(previewHeaders).toContain("Content-Security-Policy:");
    expect(previewHeaders).not.toContain("'unsafe-inline'");
    expect(previewHeaders).toContain("Strict-Transport-Security:");
    expect(previewHeaders).toContain("Cross-Origin-Opener-Policy: same-origin");
    expect(previewHeaders).toContain("Permissions-Policy:");

    expect(wranglerConfig).toContain('"name": "padgett-design"');
    expect(wranglerConfig).toContain('"design.apadgett.com"');
    expect(wranglerConfig).toContain('"directory": "./dist"');
    expect(fs.existsSync(path.join(rootDir, "preview/public/favicon.svg"))).toBe(true);
  });

  it("renders interactive specimen sections, comparator, 5-app accents, chart lab, primitives, motion, contrast matrix, and colophon cleanly", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { app, flushPreview, click } = await mountPreview();

    expect(app.textContent ?? "").not.toMatch(
      /Warm Midnight Sanctuary|Alabaster Linen|Warm Alabaster|Stone Linen/i
    );

    // Split-Screen Dark/Light Comparator responds to keyboard and preset snaps
    const splitSlider = within(app).getByRole("slider", { name: "Compare dark and light themes" });
    expect(splitSlider.getAttribute("aria-valuenow")).toBe("50");
    fireEvent.keyDown(splitSlider, { key: "ArrowRight" });
    flushPreview();
    expect(splitSlider.getAttribute("aria-valuenow")).toBe("55");

    // Working segment() switcher filters Tokens vs Components cleanly
    const sectionGroup = within(app).getByRole("radiogroup", { name: "Preview sections" });
    const tokensRadio = within(sectionGroup).getByRole("radio", { name: "Tokens" });
    fireEvent.click(tokensRadio);
    flushPreview();
    expect(tokensRadio.getAttribute("aria-checked")).toBe("true");
    expect(app.querySelector('svg[aria-label*="ensemble"]')).toBeNull();
    expect(within(app).getByText("Surface Elevation Ladder")).toBeTruthy();
    expect(within(app).getByText("Live Dual-Role Contrast Matrix")).toBeTruthy();

    // Contrast matrix reports zero failing rows
    const contrastSection = within(app).getByLabelText("Live dual-role contrast matrix");
    expect(within(contrastSection).queryByText("Fail")).toBeNull();

    const componentsRadio = within(sectionGroup).getByRole("radio", { name: "Components" });
    fireEvent.click(componentsRadio);
    flushPreview();
    expect(componentsRadio.getAttribute("aria-checked")).toBe("true");
    expect(within(app).queryByText("Surface Elevation Ladder")).toBeNull();

    // Chart Lab renders responsive touch-pan-y SVG and updates readout on scrub
    const svg = app.querySelector<SVGSVGElement>('svg[aria-label*="ensemble"]')!;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute("viewBox")).toMatch(/^0 0 \d+ \d+$/);
    expect(svg.getAttribute("class")).toContain("touch-pan-y");
    const rect = { width: 340, height: 240, left: 0 } as DOMRect;
    vi.spyOn(svg, "getBoundingClientRect").mockReturnValue(rect);
    const ev = new MouseEvent("pointerdown", { bubbles: true, clientX: 170 });
    Object.defineProperty(ev, "pointerType", { value: "mouse" });
    svg.dispatchEvent(ev);
    flushPreview();
    expect(app.textContent).toContain("10–90% spread:");

    // Motion Playground simulated reduced motion switch updates stage attribute
    const motionSwitch = within(app).getByRole("switch", { name: "Simulate reduced motion" });
    fireEvent.click(motionSwitch);
    flushPreview();
    expect(app.querySelector('[data-reduced="true"]')).toBeTruthy();

    // Primitives Gallery Forms tab verifies aria-invalid error field
    fireEvent.click(within(app).getByRole("tab", { name: "Forms & Controls" }));
    flushPreview();
    expect(app.querySelector('input[aria-invalid="true"]')).toBeTruthy();

    // Primitives Gallery Overlays tab verifies Toast Undo restores state
    fireEvent.click(within(app).getByRole("tab", { name: "Overlays & Loading" }));
    flushPreview();
    click("Archive with Undo Toast");
    const undoBtn = within(document.body).getByRole("button", { name: "Undo" });
    fireEvent.click(undoBtn);
    flushPreview();
    expect(document.body.textContent).toContain("Archive undone");

    // Switch back to Overview and verify 5-app accent + theme switching
    fireEvent.click(within(sectionGroup).getByRole("radio", { name: "Overview" }));
    flushPreview();
    click("Botanical Sage · Household Finance");
    expect(document.documentElement.getAttribute("data-accent")).toBe("sage");

    const themeGroup = within(app).getByRole("radiogroup", { name: "Color theme" });
    fireEvent.click(within(themeGroup).getByRole("radio", { name: "Light" }));
    flushPreview();
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(window.localStorage.getItem("pd-preview-theme")).toBe("light");

    // Sheet open + close releases scroll lock cleanly
    click("Open Sheet");
    const dialog = document.querySelector<HTMLDialogElement>("dialog")!;
    expect(dialog).toBeTruthy();
    expect(document.body.style.overflow).toBe("hidden");
    const closeBtn = Array.from(dialog.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Close"
    )!;
    fireEvent.click(closeBtn);
    flushPreview();
    expect(document.querySelector("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");

    // Colophon footer links cleanly to portfolio and GitHub
    const portfolioLink = within(app).getByRole("link", { name: /Portfolio/i });
    expect(portfolioLink.getAttribute("href")).toBe("https://apadgett.com/projects");
    const githubLink = within(app).getByRole("link", { name: /GitHub/i });
    expect(githubLink.getAttribute("href")).toBe(
      "https://github.com/padgett-andrew/padgett-design"
    );

    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
