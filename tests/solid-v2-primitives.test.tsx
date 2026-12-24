import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Checkbox,
  Disclosure,
  IconButton,
  MetricTile,
  Slider,
  Switch,
  TabPanel,
  Tabs,
  ThemeProvider,
  Tooltip,
  useTheme,
} from "../src/solid/index";
import { themeInitPlugin } from "../src/vite";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-theme-preference");
  vi.restoreAllMocks();
});

describe("@apadgett/design v2.0 primitives & Vite plugin", () => {
  it("renders Checkbox with checked/indeterminate states and Switch with role='switch'", () => {
    const [checked, setChecked] = createSignal(false);
    const [indet, setIndet] = createSignal(true);
    const [enabled, setEnabled] = createSignal(false);

    const { getByRole, getByLabelText } = render(() => (
      <div>
        <Checkbox
          checked={checked()}
          indeterminate={indet()}
          onChange={(next) => {
            setIndet(false);
            setChecked(next);
          }}
          label="Include taxes"
          description="Apply 50-state tax brackets"
        />
        <Switch
          checked={enabled()}
          onChange={setEnabled}
          label="Severe alerts"
          description="Show high-priority weather alerts"
        />
      </div>
    ));
    flush();

    const cb = getByLabelText(/Include taxes/) as HTMLInputElement;
    expect(cb.indeterminate).toBe(true);
    fireEvent.click(cb);
    flush();
    expect(checked()).toBe(true);
    expect(cb.indeterminate).toBe(false);

    const sw = getByRole("switch", { name: "Severe alerts" });
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(sw.className).toContain("min-h-[44px]");
    fireEvent.click(sw);
    flush();
    expect(enabled()).toBe(true);
    expect(sw.getAttribute("aria-checked")).toBe("true");
  });

  it("renders Slider with formatted readout, scaleX fill, and input updates", () => {
    const [val, setVal] = createSignal(60);
    const { getByRole, getByText, container } = render(() => (
      <Slider
        label="Equity weight"
        min={20}
        max={100}
        step={5}
        value={val()}
        onChange={setVal}
        formatValue={(v) => `${v}%`}
      />
    ));
    flush();

    expect(getByText("60%")).toBeTruthy();
    const range = getByRole("slider", { name: "Equity weight" }) as HTMLInputElement;
    expect(range.getAttribute("aria-valuetext")).toBe("60%");
    const fill = container.querySelector<HTMLElement>("[data-slider-fill]")!;
    expect(fill.style.transform).toBe("scaleX(0.5000)");

    fireEvent.input(range, { target: { value: "80" } });
    flush();
    expect(val()).toBe(80);
    expect(getByText("80%")).toBeTruthy();
    expect(fill.style.transform).toBe("scaleX(0.7500)");
  });

  it("renders accessible Tabs + TabPanel with keyboard navigation skipping disabled tabs", () => {
    const [active, setActive] = createSignal<"one" | "two" | "three">("one");
    const { getByRole, getByText, queryByText } = render(() => (
      <div>
        <Tabs
          ariaLabel="Demo tabs"
          idPrefix="demo"
          value={active()}
          onChange={setActive}
          items={[
            { value: "one", label: "First" },
            { value: "two", label: "Second", disabled: true },
            { value: "three", label: "Third", badge: 4 },
          ]}
        />
        <TabPanel value="one" activeValue={active()} idPrefix="demo">
          Panel One Content
        </TabPanel>
        <TabPanel value="three" activeValue={active()} idPrefix="demo">
          Panel Three Content
        </TabPanel>
      </div>
    ));
    flush();

    const tab1 = getByRole("tab", { name: "First" });
    const tab3 = getByRole("tab", { name: /Third/ });
    expect(tab1.getAttribute("aria-selected")).toBe("true");
    expect(getByText("Panel One Content")).toBeTruthy();
    expect(queryByText("Panel Three Content")).toBeNull();

    // ArrowRight skips disabled tab "two" directly to "three"
    fireEvent.keyDown(tab1, { key: "ArrowRight" });
    flush();
    expect(active()).toBe("three");
    expect(tab3.getAttribute("aria-selected")).toBe("true");
    expect(getByText("Panel Three Content")).toBeTruthy();
  });

  it("renders Disclosure, portaled Tooltip, IconButton, and MetricTile cleanly", () => {
    const onIconClick = vi.fn();
    const { getByRole, getByText, queryByText } = render(() => (
      <div>
        <Disclosure title="Assumptions" summary="3 items">
          <p>Detailed actuarial notes</p>
        </Disclosure>
        <Tooltip content="Explains ensemble spread">
          <IconButton aria-label="Show info" shape="circle" onClick={onIconClick}>
            <span>?</span>
          </IconButton>
        </Tooltip>
        <MetricTile
          label="Runway"
          value="31.4 yrs"
          delta="+2.4 yrs"
          deltaTone="positive"
          detail="Median block bootstrap"
        />
      </div>
    ));
    flush();

    // Disclosure toggles content and aria-expanded
    const discBtn = getByRole("button", { name: /Assumptions/ });
    expect(discBtn.getAttribute("aria-expanded")).toBe("false");
    expect(queryByText("Detailed actuarial notes")).toBeNull();
    fireEvent.click(discBtn);
    flush();
    expect(discBtn.getAttribute("aria-expanded")).toBe("true");
    expect(getByText("Detailed actuarial notes")).toBeTruthy();

    // IconButton enforces aria-label & >=44px mobile touch target, and Tooltip opens on focus + closes on Escape
    const iconBtn = getByRole("button", { name: "Show info" });
    expect(iconBtn.className).toContain("h-11");
    expect(iconBtn.className).toContain("w-11");
    expect(iconBtn.className).toContain("rounded-full");
    fireEvent.click(iconBtn);
    expect(onIconClick).toHaveBeenCalledTimes(1);

    fireEvent.focusIn(iconBtn);
    flush();
    const tip = screen.getByRole("tooltip");
    expect(tip.textContent).toBe("Explains ensemble spread");
    fireEvent.keyDown(document, { key: "Escape" });
    flush();
    expect(screen.queryByRole("tooltip")).toBeNull();

    // MetricTile renders tabular value & positive delta
    expect(getByText("Runway")).toBeTruthy();
    expect(getByText("31.4 yrs").className).toContain("num");
    expect(getByText("+2.4 yrs").className).toContain("text-sage");
  });

  it("hydrates ThemeProvider without clobbering stored localStorage preference", () => {
    window.localStorage.setItem("hydration-key", "light");
    let api!: ReturnType<typeof useTheme>;
    function Reader() {
      api = useTheme();
      return null;
    }

    render(() => (
      <ThemeProvider storageKey="hydration-key" defaultPreference="dark">
        <Reader />
      </ThemeProvider>
    ));
    flush();

    expect(api.preference()).toBe("light");
    expect(api.resolved()).toBe("light");
    expect(window.localStorage.getItem("hydration-key")).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });

  it("exposes themeInitPlugin from @apadgett/design/vite that injects <script> and emits theme-init.js", () => {
    const plugin = themeInitPlugin({
      storageKey: "custom-app-theme",
      defaultTheme: "system",
      fallbackTheme: "light",
    });
    expect(plugin.name).toBe("padgett-design-theme-init");

    const emitFile = vi.fn();
    const generateBundle = plugin.generateBundle as unknown as (this: {
      emitFile: typeof emitFile;
    }) => void;
    generateBundle.call({ emitFile });
    expect(emitFile).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "asset",
        fileName: "theme-init.js",
        source: expect.stringContaining("data-storage-key"),
      })
    );

    const transform = plugin.transformIndexHtml as {
      handler: () => Array<{ tag: string; attrs: Record<string, string>; injectTo: string }>;
    };
    const tags = transform.handler();
    expect(tags).toHaveLength(1);
    expect(tags[0]).toEqual({
      tag: "script",
      attrs: {
        src: "/theme-init.js",
        "data-storage-key": "custom-app-theme",
        "data-default-theme": "system",
        "data-fallback-theme": "light",
      },
      injectTo: "head-prepend",
    });
  });
});
