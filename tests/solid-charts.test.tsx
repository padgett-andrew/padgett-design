import { cleanup, render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChartLiveRegion, createChartTouchScrub, createChartWidth } from "../src/solid/charts";

const originalResizeObserver = globalThis.ResizeObserver;
const originalRaf = window.requestAnimationFrame;
const originalCaf = window.cancelAnimationFrame;

function makePointerEvent(
  type: string,
  opts: { clientX?: number; clientY?: number; pointerType?: string; pointerId?: number } = {}
): PointerEvent {
  const ev = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: opts.clientX ?? 0,
    clientY: opts.clientY ?? 0,
  });
  Object.defineProperty(ev, "pointerType", { value: opts.pointerType ?? "mouse" });
  Object.defineProperty(ev, "pointerId", { value: opts.pointerId ?? 1 });
  return ev as unknown as PointerEvent;
}

afterEach(() => {
  cleanup();
  globalThis.ResizeObserver = originalResizeObserver;
  window.requestAnimationFrame = originalRaf;
  window.cancelAnimationFrame = originalCaf;
  vi.restoreAllMocks();
});

describe("@apadgett/design/solid/charts hooks", () => {
  it("measures narrow (<200px) containers unconditionally on mount, batches ResizeObserver via rAF, and cleans up", () => {
    const roCallbacks: ResizeObserverCallback[] = [];
    const triggerResize = (width: number) => {
      for (const cb of roCallbacks) {
        cb([{ contentRect: { width } } as ResizeObserverEntry], {} as ResizeObserver);
      }
    };
    const observe = vi.fn();
    const disconnect = vi.fn();

    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        roCallbacks.push(cb);
      }
      observe = observe;
      unobserve = vi.fn();
      disconnect = disconnect;
    }

    const rafQueue = new Map<number, FrameRequestCallback>();
    let rafSeq = 1;
    window.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      const id = rafSeq++;
      rafQueue.set(id, cb);
      return id;
    });
    window.cancelAnimationFrame = vi.fn((id: number) => {
      rafQueue.delete(id);
    });
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

    let chartApi!: ReturnType<typeof createChartWidth>;
    function Harness() {
      chartApi = createChartWidth(350, { minWidth: 100, compactBreakpoint: 300 });
      return (
        <section
          ref={(el) => {
            vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
              width: 162,
              height: 120,
              left: 0,
              top: 0,
              right: 162,
              bottom: 120,
              x: 0,
              y: 0,
              toJSON: () => ({}),
            });
            chartApi.ref(el);
          }}
        />
      );
    }

    const { unmount } = render(() => <Harness />);
    flush();

    // Unconditionally measures 162px even though < 200px (old hardcoded floor)
    expect(chartApi.width()).toBe(162);
    expect(chartApi.isCompact()).toBe(true);
    expect(observe).toHaveBeenCalledTimes(1);

    // ResizeObserver batches multiple updates into a single rAF frame
    triggerResize(320);
    triggerResize(420);
    expect(rafQueue.size).toBe(1);
    for (const cb of [...rafQueue.values()]) cb(16);
    flush();
    expect(chartApi.width()).toBe(420);
    expect(chartApi.isCompact()).toBe(false);

    // Sub-threshold width (< minWidth) is ignored
    triggerResize(40);
    for (const cb of [...rafQueue.values()]) cb(32);
    flush();
    expect(chartApi.width()).toBe(420);

    // Pending rAF and ResizeObserver are cleaned up on unmount
    triggerResize(500);
    unmount();
    flush();
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
  });

  it("handles mouse hover, touch tap pin/unpin, horizontal scrub, capture outside-click, null container unpin, scroll invalidation, and keyboard scrubbing", () => {
    let scrubApi!: ReturnType<typeof createChartTouchScrub>;
    let containerEl: HTMLDivElement | null = null;
    let svgEl!: SVGSVGElement;
    let useNullContainer = false;
    let seriesCount = 5;

    const getRect = vi.fn(
      () =>
        ({
          width: 400,
          height: 200,
          left: 0,
          top: 0,
          right: 400,
          bottom: 200,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect
    );

    function Harness() {
      scrubApi = createChartTouchScrub({
        container: () => (useNullContainer ? null : containerEl),
        count: () => seriesCount,
        resolveIndex: (clientX, rect) => {
          const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
          return Math.round(frac * (seriesCount - 1));
        },
      });
      return (
        <div>
          <button type="button" data-testid="outside" onPointerDown={(e) => e.stopPropagation()}>
            Outside
          </button>
          <div ref={(el) => (containerEl = el)}>
            <svg
              ref={(el) => {
                svgEl = el;
                vi.spyOn(el, "getBoundingClientRect").mockImplementation(getRect);
              }}
              tabindex="0"
              {...scrubApi.handlers}
            />
          </div>
        </div>
      );
    }

    const { getByTestId } = render(() => <Harness />);
    flush();

    // 1. Mouse hover + leave
    svgEl.dispatchEvent(makePointerEvent("pointerenter", { pointerType: "mouse" }));
    svgEl.dispatchEvent(makePointerEvent("pointermove", { pointerType: "mouse", clientX: 200 }));
    flush();
    expect(scrubApi.hoverIdx()).toBe(2);
    expect(scrubApi.pinned()).toBe(false);

    // Window scroll invalidates cached rect so next pointermove re-reads getBoundingClientRect
    const rectCallsBeforeScroll = getRect.mock.calls.length;
    window.dispatchEvent(new Event("scroll"));
    svgEl.dispatchEvent(makePointerEvent("pointermove", { pointerType: "mouse", clientX: 300 }));
    flush();
    expect(getRect.mock.calls.length).toBeGreaterThan(rectCallsBeforeScroll);
    expect(scrubApi.hoverIdx()).toBe(3);

    svgEl.dispatchEvent(makePointerEvent("pointerleave", { pointerType: "mouse" }));
    flush();
    expect(scrubApi.hoverIdx()).toBeNull();

    // 2. Touch tap pins, second tap on same index unpins
    svgEl.dispatchEvent(
      makePointerEvent("pointerdown", {
        pointerType: "touch",
        pointerId: 2,
        clientX: 100,
        clientY: 50,
      })
    );
    svgEl.dispatchEvent(
      makePointerEvent("pointerup", {
        pointerType: "touch",
        pointerId: 2,
        clientX: 100,
        clientY: 50,
      })
    );
    flush();
    expect(scrubApi.pinned()).toBe(true);
    expect(scrubApi.hoverIdx()).toBe(1);

    svgEl.dispatchEvent(
      makePointerEvent("pointerdown", {
        pointerType: "touch",
        pointerId: 3,
        clientX: 100,
        clientY: 50,
      })
    );
    svgEl.dispatchEvent(
      makePointerEvent("pointerup", {
        pointerType: "touch",
        pointerId: 3,
        clientX: 100,
        clientY: 50,
      })
    );
    flush();
    expect(scrubApi.pinned()).toBe(false);
    expect(scrubApi.hoverIdx()).toBeNull();

    // 3. Horizontal touch drag scrubs and pins; capture-phase outside pointerdown unpins even if outside stops propagation
    svgEl.dispatchEvent(
      makePointerEvent("pointerdown", {
        pointerType: "touch",
        pointerId: 4,
        clientX: 100,
        clientY: 50,
      })
    );
    svgEl.dispatchEvent(
      makePointerEvent("pointermove", {
        pointerType: "touch",
        pointerId: 4,
        clientX: 300,
        clientY: 52,
      })
    );
    svgEl.dispatchEvent(
      makePointerEvent("pointerup", {
        pointerType: "touch",
        pointerId: 4,
        clientX: 300,
        clientY: 52,
      })
    );
    flush();
    expect(scrubApi.pinned()).toBe(true);
    expect(scrubApi.hoverIdx()).toBe(3);

    getByTestId("outside").dispatchEvent(makePointerEvent("pointerdown", { pointerType: "touch" }));
    flush();
    expect(scrubApi.pinned()).toBe(false);
    expect(scrubApi.hoverIdx()).toBeNull();

    // 4. Unpins cleanly when container() is null
    svgEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    flush();
    expect(scrubApi.pinned()).toBe(true);
    expect(scrubApi.hoverIdx()).toBe(0);

    useNullContainer = true;
    document.body.dispatchEvent(makePointerEvent("pointerdown", { pointerType: "touch" }));
    flush();
    expect(scrubApi.pinned()).toBe(false);
    expect(scrubApi.hoverIdx()).toBeNull();
    useNullContainer = false;

    // 5. Keyboard navigation: ArrowRight, ArrowLeft, End, Home, Escape
    svgEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    flush();
    expect(scrubApi.hoverIdx()).toBe(0);
    svgEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    flush();
    expect(scrubApi.hoverIdx()).toBe(1);
    svgEl.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    flush();
    expect(scrubApi.hoverIdx()).toBe(4);
    seriesCount = 3;
    svgEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    flush();
    expect(scrubApi.hoverIdx()).toBe(2);
    seriesCount = 5;
    svgEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    flush();
    expect(scrubApi.hoverIdx()).toBe(0);
    svgEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    flush();
    expect(scrubApi.hoverIdx()).toBeNull();
    expect(scrubApi.pinned()).toBe(false);
  });

  it("exposes accessible svgProps (tabindex, role, aria-roledescription, handlers) and updates persistent ChartLiveRegion on keyboard scrub", () => {
    const points = [
      { label: "Mon", value: 42 },
      { label: "Tue", value: 55 },
      { label: "Wed", value: 61 },
    ];
    let svgEl!: SVGSVGElement;

    function AccessibleChart() {
      let wrapRef: HTMLDivElement | null = null;
      const scrub = createChartTouchScrub({
        container: () => wrapRef,
        count: () => points.length,
        resolveIndex: () => 0,
      });
      const announcement = () => {
        const idx = scrub.hoverIdx();
        if (idx === null) return "";
        const pt = points[idx];
        return pt ? `${pt.label}: ${pt.value}` : "";
      };

      return (
        <div ref={(el) => (wrapRef = el)}>
          <ChartLiveRegion text={announcement()} ariaLabel="Weekly readout" />
          <ChartLiveRegion text="Alert readout" politeness="assertive" visuallyHidden={false} />
          <svg ref={(el) => (svgEl = el)} aria-label="Weekly trend" {...scrub.svgProps} />
        </div>
      );
    }

    const { getByRole } = render(() => <AccessibleChart />);
    flush();

    // svgProps wires focusability, img role, interactive chart roledescription, and keyboard scrubbing
    expect(svgEl.getAttribute("tabindex")).toBe("0");
    expect(svgEl.getAttribute("role")).toBe("img");
    expect(svgEl.getAttribute("aria-roledescription")).toBe("interactive chart");

    // Persistent polite ChartLiveRegion starts mounted and visually hidden
    const politeRegion = getByRole("status", { name: "Weekly readout" });
    expect(politeRegion.getAttribute("aria-live")).toBe("polite");
    expect(politeRegion.getAttribute("aria-atomic")).toBe("true");
    expect(politeRegion.className).toContain("sr-only");
    expect(politeRegion.textContent).toBe("");

    // Assertive non-hidden live region option works cleanly
    const alertRegion = getByRole("alert");
    expect(alertRegion.getAttribute("aria-live")).toBe("assertive");
    expect(alertRegion.className).not.toContain("sr-only");
    expect(alertRegion.textContent).toBe("Alert readout");

    // Keyboard ArrowRight / End / Escape update and clear live region
    svgEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    flush();
    expect(politeRegion.textContent).toBe("Mon: 42");

    svgEl.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    flush();
    expect(politeRegion.textContent).toBe("Wed: 61");

    svgEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    flush();
    expect(politeRegion.textContent).toBe("");
  });

  it("renders composable ChartFrame, ChartHeader, ChartPlot, ChartGrid, ChartBand, ChartSeries (monotone + unique gradient), and ChartCrosshair", async () => {
    const {
      ChartBand,
      ChartCrosshair,
      ChartFrame,
      ChartGrid,
      ChartHeader,
      ChartPlot,
      ChartSeries,
    } = await import("../src/solid/charts");

    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    const lows = [42, 46, 51, 48, 44];
    const medians = [50, 56, 62, 58, 53];
    const highs = [58, 65, 72, 68, 61];

    const { getByRole, container, getByText } = render(() => (
      <ChartFrame
        labels={labels}
        yMin={35}
        yMax={80}
        yTicks={[40, 60, 80]}
        yUnit="°"
        announcePoint={(idx) => `${labels[idx]}: ${medians[idx]}°`}
        liveRegionLabel="Forecast readout"
      >
        <ChartHeader
          title="Weekly Outlook"
          summary={<span>Summary state</span>}
          renderActive={(idx) => <span>{`Active ${labels[idx]}: ${medians[idx]}°`}</span>}
        />
        <ChartPlot ariaLabel="Weekly temperature trend">
          <ChartGrid />
          <ChartBand lower={lows} upper={highs} />
          <ChartSeries values={medians} area />
          <ChartCrosshair />
        </ChartPlot>
      </ChartFrame>
    ));
    flush();

    expect(getByText("Weekly Outlook")).toBeTruthy();
    expect(getByText("Summary state")).toBeTruthy();

    const svg = getByRole("img", { name: "Weekly temperature trend" }) as unknown as SVGSVGElement;
    expect(svg.getAttribute("viewBox")).toMatch(/^0 0 \d+ 228$/);
    expect(svg.getAttribute("class")).toContain("touch-pan-y");

    // Unique <linearGradient> ID + >= 12px SVG labels + smooth monotone C commands
    const grad = svg.querySelector("linearGradient");
    expect(grad?.id).toBeTruthy();
    const texts = Array.from(svg.querySelectorAll("text"));
    expect(texts.length).toBeGreaterThanOrEqual(5);
    for (const t of texts) expect(t.getAttribute("font-size")).toBe("12");

    const paths = Array.from(svg.querySelectorAll("path"));
    expect(paths.some((p) => (p.getAttribute("d") ?? "").includes(" C "))).toBe(true);

    // Keyboard scrub updates ChartHeader readout, ChartLiveRegion, Crosshair, and reveals Unpin
    svg.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    flush();
    expect(getByText("Active Mon: 50°")).toBeTruthy();
    expect(getByRole("status", { name: "Forecast readout" }).textContent).toBe("Mon: 50°");
    expect(container.querySelector("circle")).toBeTruthy();

    const unpinBtn = getByRole("button", { name: "Unpin" });
    unpinBtn.click();
    flush();
    expect(getByText("Summary state")).toBeTruthy();
  });
});
