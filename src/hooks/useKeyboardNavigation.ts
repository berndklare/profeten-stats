import { useEffect } from "react";

interface UseKeyboardNavigationOptions {
  onPrev: () => void;
  onNext: () => void;
  enabled: boolean;
}

export function useKeyboardNavigation({
  onPrev,
  onNext,
  enabled,
}: UseKeyboardNavigationOptions): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    function isEditableTarget(target: EventTarget | null): boolean {
      if (!(target instanceof HTMLElement)) {
        return false;
      }
      return (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      );
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }

      if (event.key === "ArrowLeft") {
        onPrev();
      } else if (event.key === "ArrowRight") {
        onNext();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, onPrev, onNext]);
}
