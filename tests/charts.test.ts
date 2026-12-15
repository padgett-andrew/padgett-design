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

  it("formats Y ticks cleanly across temperature and sub-inch spans", () => {
    expect(formatChartTick(32.4, 10, 60, "°")).toBe("32°");
    expect(formatChartTick(0.25, 0, 1, '"')).toBe('0.25"');
    expect(formatChartTick(0.5, 0, 1, '"')).toBe('0.5"');
    expect(formatChartTick(0.015, 0, 0.05)).toBe("0.015");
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

  it("builds SVG line, area, and band paths skipping null gaps", () => {
    const xAt = (i: number) => i * 10;
    const yAt = (v: number) => 100 - v;

    expect(buildChartLinePath([10, 20, null, 30], xAt, yAt)).toBe(
      "M 0.0 90.0 L 10.0 80.0 M 30.0 70.0"
    );
    expect(buildChartAreaPath([10, 20], xAt, yAt, 100)).toBe(
      "M 0.0 90.0 L 10.0 80.0 L 10.0 100.0 L 0.0 100.0 Z"
    );
    expect(buildChartBandPath(2, [10, 20], [30, 40], xAt, yAt)).toBe(
      "M 0.0 70.0 L 10.0 60.0 L 10.0 80.0 L 0.0 90.0 Z"
    );
  });
});
