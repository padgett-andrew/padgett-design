import { afterEach, describe, expect, it, vi } from "vitest";
import * as solidSwipe from "../src/solid/sheet-swipe";
import {
  cancelSwipe,
  computeInstantVelocity,
  createIdleSwipeState,
  endSwipe,
  isInteractiveTouchTarget,
  isMobileViewport,
  moveSwipe,
  startSwipe,
} from "../src/swipe";

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  });
  vi.restoreAllMocks();
});

describe("@apadgett/design/swipe framework-agnostic state machine", () => {
  it("exports pure swipe helpers from src/swipe.ts and re-exports them identically from src/solid/sheet-swipe.ts", () => {
    expect(solidSwipe.createIdleSwipeState).toBe(createIdleSwipeState);
    expect(solidSwipe.startSwipe).toBe(startSwipe);
    expect(solidSwipe.computeInstantVelocity).toBe(computeInstantVelocity);
    expect(solidSwipe.moveSwipe).toBe(moveSwipe);
    expect(solidSwipe.endSwipe).toBe(endSwipe);
    expect(solidSwipe.cancelSwipe).toBe(cancelSwipe);
    expect(solidSwipe.isInteractiveTouchTarget).toBe(isInteractiveTouchTarget);
    expect(solidSwipe.isMobileViewport).toBe(isMobileViewport);
  });

  it("checks mobile viewport via matchMedia with innerWidth fallback", () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn((q: string) => ({ matches: q.includes("639px") })),
    });
    expect(isMobileViewport()).toBe(true);
    expect(isMobileViewport(480)).toBe(false);

    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: undefined,
    });
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    expect(isMobileViewport()).toBe(true);
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
    expect(isMobileViewport()).toBe(false);
  });

  it("initializes idle state, starts active swipe, and resets cleanly via cancelSwipe", () => {
    const idle = createIdleSwipeState();
    expect(idle.active).toBe(false);
    expect(idle.axis).toBe("undecided");
    expect(idle.dragY).toBe(0);

    const started = startSwipe(100, 200, 1000, false);
    expect(started.active).toBe(true);
    expect(started.startX).toBe(100);
    expect(started.startY).toBe(200);
    expect(started.samples).toEqual([{ y: 200, time: 1000 }]);

    const cancelled = cancelSwipe();
    expect(cancelled).toEqual(idle);
  });

  it("locks axis, ignores micro-jitter, cancels horizontal swipes, and respects bodyScrollTop", () => {
    const s0 = startSwipe(100, 200, 1000, false);

    // Below 8px slop stays undecided without preventDefault
    const jitter = moveSwipe(s0, 103, 204, 1016, { expanded: false, bodyScrollTop: 0 });
    expect(jitter.state.axis).toBe("undecided");
    expect(jitter.preventDefault).toBe(false);

    // Horizontal drag cancels swipe
    const horiz = moveSwipe(s0, 130, 203, 1032, { expanded: false, bodyScrollTop: 0 });
    expect(horiz.state.active).toBe(false);
    expect(horiz.state.axis).toBe("horizontal");
    expect(horiz.preventDefault).toBe(false);

    // Body swipe cancels if scrolled down or pulling upward
    const bodyStart = startSwipe(100, 200, 1000, true);
    const scrolled = moveSwipe(bodyStart, 100, 240, 1020, { expanded: false, bodyScrollTop: 12 });
    expect(scrolled.state.active).toBe(false);
    expect(scrolled.preventDefault).toBe(false);

    const bodyUp = moveSwipe(bodyStart, 100, 160, 1020, { expanded: false, bodyScrollTop: 0 });
    expect(bodyUp.state.active).toBe(false);
  });

  it("computes instant velocity over recent 120ms window and handles stale releases", () => {
    expect(computeInstantVelocity([])).toBe(0);
    expect(computeInstantVelocity([{ y: 100, time: 1000 }])).toBe(0);

    const v = computeInstantVelocity([
      { y: 100, time: 800 },
      { y: 120, time: 1000 },
      { y: 170, time: 1050 },
    ]);
    // 120ms window anchored at t=1000: (170 - 120) / 50 = 1.0 px/ms
    expect(v).toBeCloseTo(1.0, 2);

    // Stale release (>120ms after last touchmove) zeroes velocity so a short flick doesn't dismiss
    let s = startSwipe(50, 100, 1000, false);
    s = moveSwipe(s, 50, 140, 1030, { expanded: false, bodyScrollTop: 0 }).state;
    expect(endSwipe(s, { expanded: false }, 1035)).toBe("dismiss");
    expect(endSwipe(s, { expanded: false }, 1300)).toBe("none");
  });

  it("resolves dismiss, collapse, expand, and none outcomes across distance and velocity thresholds", () => {
    // Long slow downward drag when collapsed -> dismiss
    let s = startSwipe(50, 100, 1000, false);
    s = moveSwipe(s, 50, 200, 1500, { expanded: false, bodyScrollTop: 0 }).state;
    expect(s.dragY).toBe(100);
    expect(s.didDrag).toBe(true);
    expect(endSwipe(s, { expanded: false }, 1510)).toBe("dismiss");

    // Moderate downward drag when expanded -> collapse; huge drag -> dismiss
    expect(endSwipe(s, { expanded: true }, 1510)).toBe("collapse");
    const far = moveSwipe(s, 50, 300, 1600, { expanded: true, bodyScrollTop: 0 }).state;
    expect(endSwipe(far, { expanded: true }, 1610)).toBe("dismiss");

    // Upward drag on header when collapsed -> expand
    let up = startSwipe(50, 300, 1000, false);
    up = moveSwipe(up, 50, 250, 1200, { expanded: false, bodyScrollTop: 0 }).state;
    expect(up.upwardPull).toBe(50);
    expect(up.dragY).toBe(0);
    expect(endSwipe(up, { expanded: false }, 1210)).toBe("expand");

    // Fast short upward flick -> expand
    let flickUp = startSwipe(50, 300, 1000, false);
    flickUp = moveSwipe(flickUp, 50, 280, 1020, { expanded: false, bodyScrollTop: 0 }).state;
    expect(endSwipe(flickUp, { expanded: false }, 1025)).toBe("expand");

    // Already expanded upward pull does not translate or expand
    const expandedUp = moveSwipe(startSwipe(50, 300, 1000, false), 50, 240, 1050, {
      expanded: true,
      bodyScrollTop: 0,
    });
    expect(expandedUp.preventDefault).toBe(false);
    expect(endSwipe(expandedUp.state, { expanded: true }, 1060)).toBe("none");

    // Inactive state returns none
    expect(endSwipe(createIdleSwipeState(), { expanded: false })).toBe("none");
  });

  it("identifies interactive touch targets while exempting the sheet grab handle", () => {
    const container = document.createElement("div");
    const grabHandle = document.createElement("button");
    const grabBar = document.createElement("span");
    grabHandle.appendChild(grabBar);
    const closeBtn = document.createElement("button");
    closeBtn.textContent = "Close";
    const input = document.createElement("input");
    const plain = document.createElement("p");
    plain.textContent = "Hello";
    container.append(grabHandle, closeBtn, input, plain);

    expect(isInteractiveTouchTarget(null, grabHandle)).toBe(false);
    expect(isInteractiveTouchTarget(grabHandle, grabHandle)).toBe(false);
    expect(isInteractiveTouchTarget(grabBar, grabHandle)).toBe(false);
    expect(isInteractiveTouchTarget(closeBtn, grabHandle)).toBe(true);
    expect(isInteractiveTouchTarget(closeBtn.firstChild, grabHandle)).toBe(true);
    expect(isInteractiveTouchTarget(input, grabHandle)).toBe(true);
    expect(isInteractiveTouchTarget(plain, grabHandle)).toBe(false);
    expect(isInteractiveTouchTarget(plain.firstChild, grabHandle)).toBe(false);
  });
});
