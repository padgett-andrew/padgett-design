import { createEffect, createSignal, untrack } from "solid-js";
import { classifyTouchScrubAxis, type TouchAxisLock } from "../charts";

const MIN_CHART_WIDTH_PX = 200;
const RESIZE_NOISE_THRESHOLD_PX = 4;

interface TouchGestureSession {
  pointerId: number;
  startX: number;
  startY: number;
  axis: TouchAxisLock;
  prevIdx: number | null;
  wasPinned: boolean;
}

/**
 * Observes a chart container's rendered CSS width so SVG viewBoxes render at
 * 1:1 CSS pixels across mobile and desktop viewports, keeping axis labels crisp.
 */
export function createChartWidth(defaultWidth = 350) {
  const [width, setWidth] = createSignal(defaultWidth);
  const [el, setEl] = createSignal<HTMLDivElement | null>(null);

  createEffect(
    () => el(),
    (node) => {
      if (!node || typeof window === "undefined") return;

      const applyWidth = (rawWidth: number) => {
        if (!Number.isFinite(rawWidth) || rawWidth < MIN_CHART_WIDTH_PX) return;
        const next = Math.round(rawWidth);
        setWidth((current) =>
          Math.abs(next - current) < RESIZE_NOISE_THRESHOLD_PX ? current : next
        );
      };

      applyWidth(node.getBoundingClientRect().width);
      if (typeof ResizeObserver === "undefined") return;

      let rafId: number | null = null;
      let pendingWidth: number | null = null;

      const scheduleWidth = (rawWidth: number) => {
        pendingWidth = rawWidth;
        if (typeof window.requestAnimationFrame !== "function") {
          applyWidth(rawWidth);
          return;
        }
        if (rafId !== null) return;
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          const next = pendingWidth;
          pendingWidth = null;
          if (next !== null) applyWidth(next);
        });
      };

      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) scheduleWidth(entry.contentRect.width);
      });
      ro.observe(node);

      return () => {
        ro.disconnect();
        if (rafId !== null && typeof window.cancelAnimationFrame === "function") {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        pendingWidth = null;
      };
    }
  );

  return {
    ref: (node: HTMLDivElement) => setEl(node),
    element: el,
    width,
    isCompact: () => width() < 460,
  };
}

function createCachedRectTracker(width?: () => number) {
  let cachedRect: DOMRect | null = null;
  let cachedTarget: SVGSVGElement | null = null;
  let cachedWidth: number | undefined;

  const readWidth = () => (width ? untrack(width) : undefined);

  const clear = () => {
    cachedRect = null;
    cachedTarget = null;
    cachedWidth = undefined;
  };

  const capture = (target: SVGSVGElement): DOMRect => {
    const rect = target.getBoundingClientRect();
    cachedRect = rect;
    cachedTarget = target;
    cachedWidth = readWidth();
    return rect;
  };

  const get = (target: SVGSVGElement): DOMRect => {
    if (cachedRect !== null && cachedTarget === target && cachedWidth === readWidth()) {
      return cachedRect;
    }
    return capture(target);
  };

  return { clear, capture, get };
}

function lockTouchAxis(
  gesture: TouchGestureSession,
  e: PointerEvent & { currentTarget: SVGSVGElement }
): TouchAxisLock {
  if (gesture.axis !== "pending") return gesture.axis;
  const nextAxis = classifyTouchScrubAxis(gesture.startX, gesture.startY, e.clientX, e.clientY);
  if (nextAxis === "pending") return "pending";
  gesture.axis = nextAxis;
  if (nextAxis === "horizontal") {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
  }
  return nextAxis;
}

/**
 * Shared pointer/touch state machine for interactive SVG charts:
 * - Mouse hovers live and clears on pointerleave.
 * - Touch uses touch-pan-y so vertical scrolling is never trapped.
 * - Horizontal touch drag scrubs and pins on lift; tapping pins/unpins.
 */
export function createChartTouchScrub(options: {
  container: () => HTMLElement | null;
  resolveIndex: (clientX: number, rect: DOMRect) => number | null;
  width?: () => number;
}) {
  const [hoverIdx, setHoverIdx] = createSignal<number | null>(null);
  const [pinned, setPinned] = createSignal(false);
  const rectCache = createCachedRectTracker(options.width);
  let gesture: TouchGestureSession | null = null;

  const updateIndex = (clientX: number, rect: DOMRect, shouldPin: boolean) => {
    const idx = options.resolveIndex(clientX, rect);
    if (idx !== null) {
      setPinned(shouldPin);
      setHoverIdx(idx);
    }
  };

  const clear = () => {
    gesture = null;
    rectCache.clear();
    setPinned(false);
    setHoverIdx(null);
  };

  if (options.width) {
    const widthAccessor = options.width;
    createEffect(
      () => widthAccessor(),
      () => rectCache.clear()
    );
  }

  createEffect(
    () => pinned(),
    (isPinned) => {
      if (!isPinned || typeof document === "undefined") return;
      const onOutsidePointerDown = (e: PointerEvent) => {
        const node = options.container();
        if (node && !node.contains(e.target as Node)) {
          setPinned(false);
          setHoverIdx(null);
        }
      };
      document.addEventListener("pointerdown", onOutsidePointerDown);
      return () => document.removeEventListener("pointerdown", onOutsidePointerDown);
    }
  );

  const onPointerEnter = (e: PointerEvent & { currentTarget: SVGSVGElement }) => {
    if (e.pointerType === "mouse") rectCache.capture(e.currentTarget);
  };

  const onPointerDown = (e: PointerEvent & { currentTarget: SVGSVGElement }) => {
    const rect = rectCache.capture(e.currentTarget);
    if (e.pointerType === "mouse") {
      updateIndex(e.clientX, rect, false);
      return;
    }
    gesture = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      axis: "pending",
      prevIdx: hoverIdx(),
      wasPinned: pinned(),
    };
  };

  const onPointerMove = (e: PointerEvent & { currentTarget: SVGSVGElement }) => {
    if (e.pointerType === "mouse") {
      updateIndex(e.clientX, rectCache.get(e.currentTarget), false);
      return;
    }
    if (!gesture || gesture.pointerId !== e.pointerId) return;
    if (lockTouchAxis(gesture, e) === "horizontal") {
      updateIndex(e.clientX, rectCache.get(e.currentTarget), true);
    }
  };

  const onPointerUp = (e: PointerEvent & { currentTarget: SVGSVGElement }) => {
    if (e.pointerType === "mouse" || !gesture || gesture.pointerId !== e.pointerId) return;
    const finished = gesture;
    gesture = null;
    const rect = finished.axis === "pending" ? rectCache.get(e.currentTarget) : null;
    rectCache.clear();
    if (!rect) return;
    const idx = options.resolveIndex(e.clientX, rect);
    if (idx === null) return;
    const unpinSame = finished.wasPinned && finished.prevIdx === idx;
    setPinned(!unpinSame);
    setHoverIdx(unpinSame ? null : idx);
  };

  const onPointerCancel = (e: PointerEvent) => {
    if (gesture && gesture.pointerId === e.pointerId) gesture = null;
    rectCache.clear();
  };

  const onPointerLeave = (e: PointerEvent) => {
    rectCache.clear();
    if (e.pointerType === "mouse" && !pinned()) setHoverIdx(null);
  };

  return {
    hoverIdx,
    pinned,
    clear,
    handlers: {
      onPointerEnter,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onPointerLeave,
    },
  };
}
