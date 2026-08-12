import { useEffect, useRef } from "react";

interface UseSwipeNavigationOptions {
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  enabled: boolean;
}

const SWIPE_DISTANCE_THRESHOLD_PX = 60;
const SWIPE_MAX_DURATION_MS = 500;

function canScrollHorizontallyTowards(
  startElement: HTMLElement,
  container: HTMLElement | null,
  deltaX: number,
): boolean {
  let node: HTMLElement | null = startElement;
  while (node && node !== container) {
    const canScroll = node.scrollWidth > node.clientWidth;
    if (canScroll) {
      const atLeftEdge = node.scrollLeft <= 0;
      const atRightEdge =
        node.scrollLeft + node.clientWidth >= node.scrollWidth;
      if (deltaX > 0 && !atLeftEdge) {
        return true;
      }
      if (deltaX < 0 && !atRightEdge) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * Touch/pen swipe-to-navigate. Deliberately excludes mouse pointers so it
 * never fights click-drag text selection on desktop, which already has
 * pager buttons and keyboard arrows. Never calls preventDefault mid-gesture
 * — "was this a swipe" is only decided on pointerup by checking the final
 * delta/duration, so native vertical scroll is never interrupted.
 */
export function useSwipeNavigation<T extends HTMLElement>({
  onSwipeLeft,
  onSwipeRight,
  enabled,
}: UseSwipeNavigationOptions) {
  const containerRef = useRef<T>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !enabled) {
      return;
    }

    container.style.touchAction = "pan-y";

    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let startTarget: HTMLElement | null = null;
    let tracking = false;

    function handlePointerDown(event: PointerEvent) {
      if (event.pointerType === "mouse") {
        return;
      }
      startX = event.clientX;
      startY = event.clientY;
      startTime = event.timeStamp;
      startTarget = event.target instanceof HTMLElement ? event.target : null;
      tracking = true;
    }

    function handlePointerUp(event: PointerEvent) {
      if (!tracking) {
        return;
      }
      tracking = false;

      const deltaX = event.clientX - startX;
      const deltaY = event.clientY - startY;
      const duration = event.timeStamp - startTime;

      if (duration > SWIPE_MAX_DURATION_MS) {
        return;
      }
      if (Math.abs(deltaX) < SWIPE_DISTANCE_THRESHOLD_PX) {
        return;
      }
      if (Math.abs(deltaX) <= Math.abs(deltaY)) {
        return;
      }
      if (
        startTarget &&
        canScrollHorizontallyTowards(startTarget, container, deltaX)
      ) {
        return;
      }

      if (deltaX < 0) {
        onSwipeLeft();
      } else {
        onSwipeRight();
      }
    }

    function handlePointerCancel() {
      tracking = false;
    }

    container.addEventListener("pointerdown", handlePointerDown);
    container.addEventListener("pointerup", handlePointerUp);
    container.addEventListener("pointercancel", handlePointerCancel);

    return () => {
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("pointerup", handlePointerUp);
      container.removeEventListener("pointercancel", handlePointerCancel);
    };
  }, [enabled, onSwipeLeft, onSwipeRight]);

  return containerRef;
}
