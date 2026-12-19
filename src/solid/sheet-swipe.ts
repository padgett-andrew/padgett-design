import { createSignal } from "solid-js";
import {
  cancelSwipe,
  createIdleSwipeState,
  endSwipe,
  isInteractiveTouchTarget,
  isMobileViewport,
  moveSwipe,
  type SheetSwipeState,
  startSwipe,
} from "../swipe";

export {
  cancelSwipe,
  computeInstantVelocity,
  createIdleSwipeState,
  endSwipe,
  isInteractiveTouchTarget,
  isMobileViewport,
  moveSwipe,
  type SheetSwipeOutcome,
  type SheetSwipeState,
  startSwipe,
  type TouchSample,
} from "../swipe";

export function createSheetSwipeController(options: {
  getBody: () => HTMLDivElement | undefined;
  getGrabHandle: () => HTMLButtonElement | undefined;
  onClose: () => void;
}) {
  const [expanded, setExpanded] = createSignal(false);
  const [dragY, setDragY] = createSignal(0);
  const [dragging, setDragging] = createSignal(false);

  let swipeState: SheetSwipeState = createIdleSwipeState();
  let suppressNextHandleClick = false;
  let suppressTimer: ReturnType<typeof setTimeout> | undefined;

  const clearSuppressHandleClick = () => {
    suppressNextHandleClick = false;
    if (suppressTimer !== undefined) {
      clearTimeout(suppressTimer);
      suppressTimer = undefined;
    }
  };

  const resetSwipeState = () => {
    swipeState = cancelSwipe();
    clearSuppressHandleClick();
    setDragging(false);
    setDragY(0);
  };

  const beginSwipe = (e: TouchEvent, fromBody: boolean) => {
    if (!isMobileViewport() || e.touches?.length !== 1) return;
    if (isInteractiveTouchTarget(e.target, options.getGrabHandle())) return;
    const body = options.getBody();
    if (fromBody && body && body.scrollTop > 0) return;

    clearSuppressHandleClick();
    const touch = e.touches[0]!;
    swipeState = startSwipe(touch.clientX, touch.clientY, Date.now(), fromBody);
    setDragY(0);
    setDragging(false);
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!swipeState.active || !isMobileViewport()) return;
    if (e.touches?.length !== 1) {
      resetSwipeState();
      return;
    }
    const touch = e.touches[0]!;
    const result = moveSwipe(swipeState, touch.clientX, touch.clientY, Date.now(), {
      expanded: expanded(),
      bodyScrollTop: options.getBody()?.scrollTop ?? 0,
    });
    swipeState = result.state;
    if (!swipeState.active) {
      setDragging(false);
      setDragY(0);
      return;
    }
    if (swipeState.axis === "vertical") {
      setDragging(swipeState.dragY > 0);
      setDragY(Math.max(0, swipeState.dragY));
      if (result.preventDefault && e.cancelable) e.preventDefault();
    }
  };

  const handleTouchEnd = () => {
    if (!swipeState.active) return;
    const prev = swipeState;
    const outcome = endSwipe(prev, { expanded: expanded() }, Date.now());
    resetSwipeState();

    if (prev.didDrag && outcome !== "dismiss") {
      suppressNextHandleClick = true;
      suppressTimer = setTimeout(() => {
        suppressNextHandleClick = false;
        suppressTimer = undefined;
      }, 400);
    }

    if (outcome === "dismiss") options.onClose();
    else if (outcome === "collapse") setExpanded(false);
    else if (outcome === "expand") setExpanded(true);
  };

  const handleGrabClick = () => {
    if (suppressNextHandleClick) {
      clearSuppressHandleClick();
      return;
    }
    setExpanded((v) => !v);
  };

  return {
    expanded,
    dragY,
    dragging,
    beginSwipe,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel: resetSwipeState,
    handleGrabClick,
    clearSuppressHandleClick,
  };
}
