import { describe, expect, it } from "vitest";
import {
  buildChartAreaPath,
  buildChartBandPath,
  buildChartLinePath,
  classifyTouchScrubAxis,
  computeChartLeftPad,
  computeXTickIndices,
  formatChartTick,
} from "../src/charts";

describe("@apadgett/design/charts utilities", () => {
  it("picks collision-free X-axis ticks that always include first and last indices", () => {
    const mobile = computeXTickIndices(48, 300, 76);
    expect(mobile[0]).toBe(0);
    expect(mobile[mobile.length - 1]).toBe(47);
    for (let i = 1; i < mobile.length; i++) {
      const gapPx = ((mobile[i]! - mobile[i - 1]!) / 47) * 300;
      expect(gapPx).toBeGreaterThanOrEqual(76 * 0.95);
    }

    expect(computeXTickIndices(0, 300)).toEqual([]);
    expect(computeXTickIndices(1, 300)).toEqual([0]);
    expect(computeXTickIndices(3, 300)).toEqual([0, 1, 2]);
  });

  it("formats Y ticks cleanly across temperature, sub-inch, tiny sub-thousandth, and non-finite inputs", () => {
    expect(formatChartTick(32.4, 10, 60, "°")).toBe("32°");
    expect(formatChartTick(0.25, 0, 1, '"')).toBe('0.25"');
    expect(formatChartTick(0.5, 0, 1, '"')).toBe('0.5"');
    expect(formatChartTick(0.015, 0, 0.05)).toBe("0.015");

    // Tiny span (0..0.0005) produces distinct non-collapsed ticks
    const tiny = [0, 0.000125, 0.00025, 0.000375, 0.0005].map((v) => formatChartTick(v, 0, 0.0005));
    expect(new Set(tiny).size).toBe(5);
    expect(tiny[2]).toBe("0.00025");

    // Negative zero normalizes to "0" and non-finite values never emit "NaN"
    expect(formatChartTick(-0.0000001, 0, 10)).toBe("0");
    expect(formatChartTick(Number.NaN, 0, 10)).toBe("");
    expect(formatChartTick(Number.POSITIVE_INFINITY, 0, 10)).toBe("");
    expect(formatChartTick(5, Number.NaN, 10)).toBe("5");
  });

  it("computes dynamic left padding from formatted Y tick labels", () => {
    expect(computeChartLeftPad(["0%", "50%", "100%"])).toBeGreaterThanOrEqual(40);
    expect(computeChartLeftPad(["0", "5"])).toBe(36);
  });

  it("classifies touch gestures into pending, horizontal scrub, or vertical scroll", () => {
    expect(classifyTouchScrubAxis(100, 100, 103, 102)).toBe("pending");
    expect(classifyTouchScrubAxis(100, 100, 120, 104)).toBe("horizontal");
    expect(classifyTouchScrubAxis(100, 100, 103, 125)).toBe("vertical");
  });

  it("builds SVG line, area, and band paths with disjoint closed subpaths across null/NaN gaps", () => {
    const xAt = (i: number) => i * 10;
    const yAt = (v: number) => 100 - v;

    expect(buildChartLinePath([10, 20, null, 30], xAt, yAt)).toBe(
      "M 0.0 90.0 L 10.0 80.0 M 30.0 70.0"
    );
    expect(buildChartAreaPath([10, 20], xAt, yAt, 100)).toBe(
      "M 0.0 90.0 L 10.0 80.0 L 10.0 100.0 L 0.0 100.0 Z"
    );

    // Null & NaN gaps emit separate closed area polygons (zero diagonal cross-gap fill)
    expect(buildChartAreaPath([10, 20, null, 30, 40], xAt, yAt, 100)).toBe(
      "M 0.0 90.0 L 10.0 80.0 L 10.0 100.0 L 0.0 100.0 Z M 30.0 70.0 L 40.0 60.0 L 40.0 100.0 L 30.0 100.0 Z"
    );
    expect(buildChartAreaPath([10, 20, Number.NaN, 30, 40], xAt, yAt, 100)).toBe(
      "M 0.0 90.0 L 10.0 80.0 L 10.0 100.0 L 0.0 100.0 Z M 30.0 70.0 L 40.0 60.0 L 40.0 100.0 L 30.0 100.0 Z"
    );
    expect(buildChartAreaPath([10], xAt, yAt, 100)).toBe("");
    expect(buildChartAreaPath([10, 20], xAt, yAt, Number.NaN)).toBe("");

    // Band path emits separate closed polygons across null/NaN gaps instead of bridging
    expect(buildChartBandPath(2, [10, 20], [30, 40], xAt, yAt)).toBe(
      "M 0.0 70.0 L 10.0 60.0 L 10.0 80.0 L 0.0 90.0 Z"
    );
    expect(buildChartBandPath(5, [10, 20, null, 30, 40], [30, 40, null, 50, 60], xAt, yAt)).toBe(
      "M 0.0 70.0 L 10.0 60.0 L 10.0 80.0 L 0.0 90.0 Z M 30.0 50.0 L 40.0 40.0 L 40.0 60.0 L 30.0 70.0 Z"
    );

    // Guards against non-finite outputs from xAt / yAt
    const badYAt = (v: number) => (v === 20 ? Number.POSITIVE_INFINITY : 100 - v);
    expect(buildChartLinePath([10, 20, 30], xAt, badYAt)).toBe("M 0.0 90.0 M 20.0 70.0");
    expect(buildChartLinePath([10, 20, 30], xAt, badYAt)).not.toContain("Infinity");
    expect(buildChartAreaPath([10, 20, 30, 40], xAt, badYAt, 100)).toBe(
      "M 20.0 70.0 L 30.0 60.0 L 30.0 100.0 L 20.0 100.0 Z"
    );
  });

  it("builds overshoot-free Fritsch-Carlson monotone cubic spline line, area, and band paths + area fade stops", async () => {
    const { buildAreaFadeStops } = await import("../src/charts");
    const xAt = (i: number) => i * 20;
    const yAt = (v: number) => 100 - v;

    // Step plateau [0, 0, 50, 50]: monotone spline must clamp tangents so control points never overshoot [50, 100]
    const stepPath = buildChartLinePath([0, 0, 50, 50], xAt, yAt, { curve: "monotone" });
    expect(stepPath).toContain(" C ");
    const coords = [...stepPath.matchAll(/(-?\d+\.\d+)\s+(-?\d+\.\d+)/g)].map((m) => ({
      x: Number.parseFloat(m[1]!),
      y: Number.parseFloat(m[2]!),
    }));
    expect(coords.length).toBeGreaterThanOrEqual(7);
    for (const pt of coords) {
      expect(pt.y).toBeGreaterThanOrEqual(50);
      expect(pt.y).toBeLessThanOrEqual(100);
    }

    // Monotone area and band paths handle null gaps cleanly
    const areaPath = buildChartAreaPath([10, 25, 40, null, 20, 35, 30], xAt, yAt, 100, {
      curve: "monotone",
    });
    expect(areaPath.split(" Z").length - 1).toBe(2);
    expect(areaPath).toContain(" C ");

    const bandPath = buildChartBandPath(4, [10, 15, 22, 18], [30, 38, 46, 40], xAt, yAt, {
      curve: "monotone",
    });
    expect(bandPath).toMatch(/^M 0\.0 70\.0 C .* L 60\.0 82\.0 C .* Z$/);

    const stops = buildAreaFadeStops("var(--pd-color-accent-solid)", {
      topOpacity: 0.3,
      bottomOpacity: 0.02,
    });
    expect(stops).toHaveLength(3);
    expect(stops[0]).toEqual({
      offset: "0%",
      stopColor: "var(--pd-color-accent-solid)",
      stopOpacity: 0.3,
    });
    expect(stops[2]?.stopOpacity).toBe(0.02);
  });
});
