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

  it("keeps src/theme-init.js zero-dependency and strict-CSP safe", () => {
    expect(themeInitJs).not.toMatch(/\b(import|require)\b/);
    expect(themeInitJs).not.toMatch(
      /\b(eval|Function|innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/
    );
    expect(themeInitJs).toContain("data-storage-key");
    expect(themeInitJs).toContain("data-theme");
  });

  it("renders preview without internal theme codenames, switches segment views, themes, accents, charts, and Sheet cleanly", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { app, flushPreview, click } = await mountPreview();

    expect(app.textContent ?? "").not.toMatch(/Warm Midnight Sanctuary|Alabaster Linen/i);
    expect(previewHtml).not.toMatch(/Warm Midnight Sanctuary|Alabaster Linen/i);

    // Working segment() switcher filters Tokens vs Components cleanly
    const sectionGroup = within(app).getByRole("radiogroup", { name: "Preview sections" });
    const tokensRadio = within(sectionGroup).getByRole("radio", { name: "Tokens" });
    fireEvent.click(tokensRadio);
    flushPreview();
    expect(tokensRadio.getAttribute("aria-checked")).toBe("true");
    expect(app.querySelector('svg[aria-label*="ensemble"]')).toBeNull();
    expect(within(app).getByText("Surface Elevation Ladder")).toBeTruthy();

    const componentsRadio = within(sectionGroup).getByRole("radio", { name: "Components" });
    fireEvent.click(componentsRadio);
    flushPreview();
    expect(componentsRadio.getAttribute("aria-checked")).toBe("true");
    expect(within(app).queryByText("Surface Elevation Ladder")).toBeNull();
    const svg = app.querySelector<SVGSVGElement>('svg[aria-label*="ensemble"]')!;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute("viewBox")).toMatch(/^0 0 \d+ \d+$/);
    expect(svg.getAttribute("class")).toContain("touch-pan-y");

    // Scrubbing chart updates readout cleanly
    const rect = { width: 340, height: 228, left: 0 } as DOMRect;
    vi.spyOn(svg, "getBoundingClientRect").mockReturnValue(rect);
    const ev = new MouseEvent("pointerdown", { bubbles: true, clientX: 170 });
    Object.defineProperty(ev, "pointerType", { value: "mouse" });
    svg.dispatchEvent(ev);
    flushPreview();
    expect(app.textContent).toContain("10–90% spread:");

    // Switch back to Overview and test accent + theme switching
    fireEvent.click(within(sectionGroup).getByRole("radio", { name: "Overview" }));
    flushPreview();
    click("Sage · personal-finance");
    expect(document.documentElement.getAttribute("data-accent")).toBe("sage");

    const themeGroup = within(app).getByRole("radiogroup", { name: "Color theme" });
    fireEvent.click(within(themeGroup).getByRole("radio", { name: "Light" }));
    flushPreview();
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(window.localStorage.getItem("pd-preview-theme")).toBe("light");

    // Sheet open + close releases scroll lock
    click("Open example sheet");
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

    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
