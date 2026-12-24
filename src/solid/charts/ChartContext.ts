import { type Accessor, createContext, useContext } from "solid-js";
import type { createChartTouchScrub } from "./hooks";

export interface ChartContextValue {
  readonly width: Accessor<number>;
  readonly height: Accessor<number>;
  readonly isCompact: Accessor<boolean>;
  readonly leftPad: Accessor<number>;
  readonly rightPad: Accessor<number>;
  readonly topPad: Accessor<number>;
  readonly bottomPad: Accessor<number>;
  readonly plotW: Accessor<number>;
  readonly plotH: Accessor<number>;
  readonly count: Accessor<number>;
  readonly labels: Accessor<readonly string[]>;
  readonly yMin: Accessor<number>;
  readonly yMax: Accessor<number>;
  readonly yTicks: Accessor<readonly number[]>;
  readonly yTickLabels: Accessor<readonly string[]>;
  readonly xAt: (index: number) => number;
  readonly yAt: (value: number) => number;
  readonly hoverIdx: Accessor<number | null>;
  readonly pinned: Accessor<boolean>;
  readonly clearScrub: () => void;
  readonly svgProps: ReturnType<typeof createChartTouchScrub>["svgProps"];
  readonly containerRef: (el: HTMLElement | null) => void;
}

export const ChartContext = createContext<ChartContextValue | null>(null);

export function useChartContext(): ChartContextValue {
  const ctx = useContext(ChartContext);
  if (!ctx) {
    throw new Error("Chart primitives must be rendered inside <ChartFrame>");
  }
  return ctx;
}
