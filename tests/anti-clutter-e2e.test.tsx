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
const designMd = readFile("DESIGN.md");
const previewHtml = readFile("preview/index.html");
const themeInitJs = readFile("src/theme-init.js");
const PILL_SEL =
  '.pill, [class*="pill-"], span[class*="rounded-full"][class*="px-"], div[class*="rounded-full"][class*="px-"], p[class*="rounded-full"][class*="px-"]';

const getCopySection = () => {
  const start = designMd.indexOf("## Copy Restraint & Anti-Clutter Standards");
  expect(start).toBeGreaterThanOrEqual(0);
  const next = designMd.indexOf("\n## ", start + 1);
  return next === -1 ? designMd.slice(start) : designMd.slice(start, next);
};
const getPillTexts = (root: ParentNode) =>
  Array.from(root.querySelectorAll<HTMLElement>(PILL_SEL), (el) => el.textContent?.trim() ?? "");
const hasAll = (text: string, pipeList: string) => {
  for (const item of pipeList.split("|")) expect(text).toContain(item);
};
const isUppercaseEyebrow = (el: Element | null) =>
  /\buppercase\b/.test(el?.getAttribute("class") ?? "");
const getSeparatedTexts = (root: Element) => {
  const parts = [root.textContent?.trim() ?? ""];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.nodeValue?.trim();
    if (t) parts.push(t);
  }
  for (const el of root.querySelectorAll("*")) {
    const t = el.textContent?.trim();
    if (t) parts.push(t);
  }
  return parts.filter(Boolean).join(" ");
};
const expectNoHeadingEyebrow = (heading: Element) => {
  const prev = heading.previousElementSibling;
  expect(isUppercaseEyebrow(prev), `Eyebrow before "${heading.textContent}"`).toBe(false);
  expect(isUppercaseEyebrow(heading.parentElement?.previousElementSibling ?? null)).toBe(false);
  if (prev) expect(prev.matches(PILL_SEL) || Boolean(prev.querySelector(PILL_SEL))).toBe(false);
};
const requireHeading = (app: HTMLElement, title: string) => {
  const found = Array.from(app.querySelectorAll<HTMLHeadingElement>("h2")).find(
    (el) => el.textContent?.trim() === title
  );
  if (!found) throw new Error(`Missing heading "${title}"`);
  return found;
};

function expectSingleActive(section: HTMLElement, expectedId: string): void {
  expect(document.documentElement.getAttribute("data-accent")).toBe(expectedId);
  const cards = Array.from(section.querySelectorAll<HTMLElement>("[data-accent]"));
  expect(cards).toHaveLength(6);
  for (const card of cards) {
    const id = card.getAttribute("data-accent") ?? "";
    expect(getPillTexts(card), `Badges on ${id}`).toEqual(id === expectedId ? ["Active"] : []);
  }
}

function resetDom(): void {
  window.localStorage.clear();
  document.body.innerHTML = "";
  document.body.style.overflow = "";
  document.documentElement.className = "";
  for (const a of ["data-theme", "data-theme-preference", "data-accent"])
    document.documentElement.removeAttribute(a);
}

async function mountPreview() {
  vi.resetModules();
  resetDom();
  document.documentElement.setAttribute("data-accent", "blue");
  document.body.innerHTML = '<div id="app"></div>';
  const [{ flush: flushPreview }] = await Promise.all([
    import("solid-js"),
    import("../preview/main"),
  ]);
  flushPreview();
  const app = document.getElementById("app")!;
  const section = app.querySelector<HTMLElement>('section[aria-label="Featured App Accents"]')!;
  const click = (name: string | RegExp, scope: HTMLElement = app) => {
    const btn = within(scope).getByRole("button", { name });
    fireEvent.click(btn);
    flushPreview();
    return btn;
  };
  const apply = (id: string) =>
    click("Apply", section.querySelector<HTMLElement>(`[data-accent="${id}"]`)!);
  const closeSheet = (dialog: HTMLDialogElement) => {
    const btn = Array.from(dialog.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Close"
    );
    expect(btn).toBeDefined();
    fireEvent.click(btn!);
    flushPreview();
  };
  return { app, section, flushPreview, click, apply, closeSheet };
}

afterEach(() => {
  cleanup();
  resetSheetScrollLockForTests();
  resetDom();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Tier 1 — F1: DESIGN.md Value Test & Anti-Clutter Rules", () => {
  it("PD-T1-1: codifies the End-User Value Test in Copy Restraint & Anti-Clutter Standards", () => {
    const items =
      "End-User Value Test|Is this information valuable?|Does it help the end user?|If not, remove it.";
    hasAll(getCopySection(), items);
  });
  it("PD-T1-2: bans category/domain pills, eyebrow kickers, and synonym stacks above titles", () => {
    const s = getCopySection();
    expect(s).toMatch(/No category\/domain pills, eyebrow kickers/i);
    hasAll(s, "Finance|Household Finance|Month Note|Wealth Note|Complete|Active Focus|Guardrail");
  });
  it("PD-T1-3: bans meta-copy, vendor/codename leaks, version pills, and citations", () => {
    const s = getCopySection();
    hasAll(s, "resets daily|legal disclaimers|dismissed-card stub|fake assistant greetings");
    hasAll(s, "Swipe →|vendor/provider names|Warm Midnight Sanctuary|Alabaster Linen");
    hasAll(s, "hardcoded version pills|academic citations|Bandura|EWMA");
  });
  it("PD-T1-4: bans restated Sheet subtitles and EmptyState descriptions duplicating titles", () => {
    const s = getCopySection();
    hasAll(s, "Sheet.subtitle|EmptyState.description|button-echoing descriptions");
    expect(s).toMatch(/already communicate/i);
  });
  it("PD-T1-5: bans numeric & routine-default Badge pills and codifies one source of truth", () => {
    const s = getCopySection();
    expect(s).toMatch(/never wrap numbers in pills/i);
    expect(s).toMatch(/One source of truth per metric, fact, and control/i);
    hasAll(s, ".num|0.0%|On Track|Steady|Neutral");
  });
  it("PD-T1-5b: codifies reading-order, dynamic-state, and test-hygiene rules and bundles copy-restraint skill", () => {
    const s = getCopySection();
    expect(s).toMatch(/top-to-bottom visual reading order/i);
    expect(s).toMatch(/Verify every dynamic state/i);
    expect(s).toMatch(/Never let brittle copy tests protect bad copy/i);
    hasAll(s, "2 live studies|Study 01|Upcoming|off-by-one|skills/copy-restraint/SKILL.md");

    const pkg = JSON.parse(readFile("package.json")) as { files: string[] };
    expect(pkg.files).toContain("skills");
    const skill = readFile("skills/copy-restraint/SKILL.md");
    hasAll(skill, "name: copy-restraint|# Copy Restraint & End-User Value|## The Core Test");
  });
});

describe("Tier 1 — F2: Rendered preview/main.tsx Anti-Clutter Hygiene", () => {
  it("PD-T1-6: renders clean header with @apadgett/design, zero version pill, single theme toggle", async () => {
    const { app } = await mountPreview();
    const header = app.querySelector("header")!;
    expect(header.textContent).toContain("@apadgett/design");
    expect(getSeparatedTexts(header)).not.toMatch(/\bv\d+\.\d+(?:\.\d+)?\b/i);
    expect(getPillTexts(header)).toHaveLength(0);
    expect(header.querySelectorAll('[role="group"][aria-label="Color theme"]')).toHaveLength(1);
    expect(header.querySelectorAll('button[aria-label*="Switch to"]')).toHaveLength(0);
    expect(previewHtml).toContain("<title>@apadgett/design</title>");
    expect(previewHtml).not.toContain("Living Preview");
  });
  it("PD-T1-7: hero Card opens directly with h1 and zero theme-codename eyebrow", async () => {
    const { app } = await mountPreview();
    const hero = app.querySelector<HTMLElement>(".hero-card")!;
    expect(hero.firstElementChild?.tagName).toBe("H1");
    expect(hero.querySelector("h1")?.textContent?.trim().length).toBeGreaterThan(10);
    expect(hero.textContent).not.toMatch(/Warm Midnight Sanctuary|Alabaster Linen/i);
  });
  it("PD-T1-8: showcase omits eyebrows, numeric chart badges, and EmptyState filler", async () => {
    const { app } = await mountPreview();
    const titles = "Open-Canvas Ensemble Trend|Tonal Panel & Borderless Tiles|Loading Skeletons";
    for (const title of titles.split("|")) expectNoHeadingEyebrow(requireHeading(app, title));
    expect(getPillTexts(app.querySelector(".chart-card")!)).toHaveLength(0);
    const emptyState = within(app).getByText("No saved views yet").parentElement!;
    expect(emptyState.querySelectorAll("p")).toHaveLength(0);
    const removed =
      "@apadgett/design/charts|Minimal-Border Depth|Loading & Reduced Motion|Borderless Skeleton Primitives";
    for (const gone of removed.split("|")) expect(app.textContent).not.toContain(gone);
  });
  it("PD-T1-9: accent grid omits {item.id} kickers above labels and zero Active Accent text", async () => {
    const { section } = await mountPreview();
    const cards = Array.from(section.querySelectorAll<HTMLElement>("[data-accent]"));
    expect(cards).toHaveLength(6);
    expect(section.textContent).not.toContain("Active Accent");
    for (const card of cards) {
      const id = card.getAttribute("data-accent") ?? "";
      expect(card.querySelectorAll('[class*="uppercase"]')).toHaveLength(0);
      const idNodes = Array.from(card.querySelectorAll("p, span")).filter(
        (n) => n.textContent?.trim().toLowerCase() === id
      );
      expect(idNodes).toHaveLength(0);
    }
  });
  it("PD-T1-10: initially renders 1 Active badge on blue and 0 on the other 5 cards", async () => {
    const { section } = await mountPreview();
    expectSingleActive(section, "blue");
  });
});

describe("Tier 2 — Boundary & Corner Cases (F1 & F2)", () => {
  it("PD-T2-1: preserves all 7 foundational DESIGN.md sections", () => {
    const sections =
      "## Aesthetic Pillars|## Per-App Signature Accents|## Theme Contract|## Rules for Contributors & AI Agents|## Mobile & Surface Hierarchy Standards|## Chart & Data Visualization Standards|## Copy Restraint & Anti-Clutter Standards";
    hasAll(designMd, sections);
  });
  it("PD-T2-2: documents all 5 consumer apps and signature accents", () => {
    const pairs =
      "apadgett-com:blue|personal-finance:sage|padgett-home:plum|weather:cerulean|macros:terracotta";
    for (const pair of pairs.split("|")) {
      const [appName, accentId] = pair.split(":");
      expect(designMd).toContain(`| \`${appName}\` | \`${accentId}\` |`);
    }
  });
  it("PD-T2-3: Sheet without subtitle and EmptyState without description emit no empty <p>", () => {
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
  it("PD-T2-4: src/theme-init.js remains zero-dependency and strict-CSP safe", () => {
    expect(themeInitJs).not.toMatch(/\b(import|require)\b/);
    expect(themeInitJs).not.toMatch(
      /\b(eval|Function|innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/
    );
    hasAll(themeInitJs, "data-storage-key|data-theme");
  });
  it("PD-T2-5: preserves Semantic Mineral Palette swatches and 3 categorical exception pills", async () => {
    const { app } = await mountPreview();
    expect(getPillTexts(requireHeading(app, "Semantic Mineral Palette").parentElement!)).toEqual(
      "Neutral Accent Blue Sage Plum Terracotta Cerulean Teal Amber Violet Rose".split(" ")
    );
    const panel = requireHeading(app, "Tonal Panel & Borderless Tiles").closest(".tonal-panel")!;
    expect(getPillTexts(panel)).toEqual(["Needs Attention", "Behind", "Reconnect"]);
  });
  it("PD-T2-6: clicking Apply on sage moves Active badge from blue to sage and sets html[data-accent]", async () => {
    const { app, section, apply } = await mountPreview();
    apply("sage");
    expectSingleActive(section, "sage");
    const pressed = (name: string) =>
      within(app).getByRole("button", { name }).getAttribute("aria-pressed");
    expect(pressed("Sage · personal-finance")).toBe("true");
    expect(pressed("Blue · apadgett.com")).toBe("false");
  });
  it("PD-T2-7: selecting non-featured accents (amber, violet) yields 0 Active badges across featured cards", async () => {
    const { section, click } = await mountPreview();
    for (const entry of "Amber · highlight:amber|Violet · accent:violet".split("|")) {
      const [label, id] = entry.split(":");
      click(label!);
      expect(document.documentElement.getAttribute("data-accent")).toBe(id);
      expect(getPillTexts(section)).toHaveLength(0);
    }
  });
  it("PD-T2-8: re-selecting blue after a non-featured accent restores the single Active badge", async () => {
    const { section, click, apply } = await mountPreview();
    click("Violet · accent");
    expect(getPillTexts(section)).toHaveLength(0);
    apply("blue");
    expectSingleActive(section, "blue");
  });
  it("PD-T2-9: toggling Preview PageSkeleton mounts borderless PageSkeleton and toggles cleanly back", async () => {
    const { app, click } = await mountPreview();
    click("Preview PageSkeleton");
    const status = within(app).getByRole("status", { name: "Loading content" });
    expect(status.querySelectorAll(".skeleton").length).toBeGreaterThanOrEqual(3);
    expect(status.innerHTML).not.toContain("border-border");
    click("Show Samples");
    expect(within(app).queryByRole("status", { name: "Loading content" })).toBeNull();
    expect(within(app).getByRole("status", { name: "Loading summary lines" })).toBeTruthy();
  });
  it("PD-T2-10: opening Open Sheet mounts dialog without subtitle and Close releases scroll lock", async () => {
    const { click, closeSheet } = await mountPreview();
    click("Open Sheet");
    const dialog = document.querySelector<HTMLDialogElement>("dialog")!;
    expect(dialog.querySelector("h2")?.textContent?.trim()).toBe("Example Sheet");
    expect(dialog.querySelector("h2")?.parentElement?.querySelectorAll("p")).toHaveLength(0);
    expect(document.body.style.overflow).toBe("hidden");
    closeSheet(dialog);
    expect(document.querySelector("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
  });
});

describe("Tier 3 — Cross-Feature Consistency (DESIGN.md <-> preview/)", () => {
  it("X-1: rendered preview and HTML shell contain zero internal theme codenames", async () => {
    const { app } = await mountPreview();
    expect(app.textContent ?? "").not.toMatch(/Warm Midnight Sanctuary|Alabaster Linen/i);
    expect(previewHtml).not.toMatch(/Warm Midnight Sanctuary|Alabaster Linen/i);
  });
  it("X-1/X-2: no h1 or h2 in rendered preview is preceded by an uppercase eyebrow or pill", async () => {
    const { app } = await mountPreview();
    const headings = Array.from(app.querySelectorAll("h1, h2"));
    expect(headings.length).toBeGreaterThanOrEqual(6);
    for (const h of headings) expectNoHeadingEyebrow(h);
  });
  it("X-2: responsive SVG chart preserves viewBox, touch-pan-y, 12px labels, and badge-free scrub", async () => {
    const { app, flushPreview } = await mountPreview();
    const svg = app.querySelector<SVGSVGElement>('svg[aria-label*="ensemble"]')!;
    expect(svg.getAttribute("viewBox")).toMatch(/^0 0 \d+ \d+$/);
    expect(svg.getAttribute("class")).toContain("touch-pan-y");
    expect(svg.parentElement?.className ?? "").not.toContain("border-border");
    const labels = Array.from(svg.querySelectorAll("text"));
    expect(labels.length).toBeGreaterThanOrEqual(6);
    for (const label of labels) expect(label.getAttribute("font-size")).toBe("12");
    const rect = { width: 340, height: 228, left: 0 } as DOMRect;
    vi.spyOn(svg, "getBoundingClientRect").mockReturnValue(rect);
    const ev = new MouseEvent("pointerdown", { bubbles: true, clientX: 170 });
    Object.defineProperty(ev, "pointerType", { value: "mouse" });
    svg.dispatchEvent(ev);
    flushPreview();
    const chartCard = svg.closest<HTMLElement>(".chart-card")!;
    expect(chartCard.textContent).toContain("10–90% spread:");
    expect(getPillTexts(chartCard)).toHaveLength(0);
  });
});

describe("Tier 4 — End-User Interactive Preview Walkthrough (W1)", () => {
  it("W1: walks through accents, theme toggle, segmented tabs, PageSkeleton, and Sheet cleanly", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { app, section, click, apply, closeSheet } = await mountPreview();
    const header = app.querySelector<HTMLElement>("header")!;
    const expectTheme = (mode: "dark" | "light", pref: "dark" | "light" | "system") => {
      const root = document.documentElement;
      expect(root.classList.contains(mode)).toBe(true);
      expect(root.classList.contains(mode === "dark" ? "light" : "dark")).toBe(false);
      expect(root.getAttribute("data-theme")).toBe(mode);
      expect(root.getAttribute("data-theme-preference")).toBe(pref);
      expect(window.localStorage.getItem("pd-preview-theme")).toBe(pref);
    };
    expectTheme("dark", "system");
    expectSingleActive(section, "blue");
    for (const id of ["sage", "terracotta"] as const) {
      apply(id);
      expectSingleActive(section, id);
    }
    click("Violet · accent");
    expect(document.documentElement.getAttribute("data-accent")).toBe("violet");
    expect(getPillTexts(section)).toHaveLength(0);
    click("Light", header);
    expectTheme("light", "light");
    click("Dark", header);
    expectTheme("dark", "dark");
    const tabs = within(app).getByRole("group", { name: "Preview sections" });
    const tokensTab = click(/Tokens/, tabs);
    expect(tokensTab.getAttribute("aria-pressed")).toBe("true");
    const componentsTab = click("Components", tabs);
    expect(componentsTab.getAttribute("aria-pressed")).toBe("true");
    expect(tokensTab.getAttribute("aria-pressed")).toBe("false");
    click("Preview PageSkeleton");
    expect(within(app).getByRole("status", { name: "Loading content" })).toBeTruthy();
    click("Show Samples");
    expect(within(app).queryByRole("status", { name: "Loading content" })).toBeNull();
    click("Open Sheet");
    const dialog = document.querySelector<HTMLDialogElement>("dialog")!;
    expect(document.body.style.overflow).toBe("hidden");
    closeSheet(dialog);
    expect(document.querySelector("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    click("Blue · apadgett.com");
    expectSingleActive(section, "blue");
    expect(app.textContent).not.toMatch(/Warm Midnight Sanctuary|Alabaster Linen|Active Accent/i);
    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
