import { useCallback, useRef } from "react";

export type PopupFocusChangeDetails = {
  reason?: string;
};

export type UsePopupFocusReturnOptions = {
  /**
   * The element that opened the popup. Defaults to the element that had focus
   * when the popup opened — enough for fields that open from their input.
   * Compound components register their trigger explicitly so Safari (which
   * does not focus buttons on click) still gets focus back on Escape.
   */
  getTrigger?: () => HTMLElement | null | undefined;
  /**
   * Runs immediately before focus moves back to the trigger. Pickers use it to
   * mark the restore as programmatic so a focus-driven open is not replayed.
   */
  beforeRestore?: (target: HTMLElement) => void;
};

/**
 * Whether closing a popup for `reason` should move focus back to its trigger.
 *
 * An outside press already puts focus where the user pressed (or clears it).
 * `@ui-sdk/core` still returns focus to the trigger when the press lands on
 * non-focusable page background (`outsidePressFocus` → `"later"` → settle on
 * pointerup). Pickers opt out of the SDK's `finalFocus` and use this helper so
 * that single case is the only one that leaves focus alone.
 */
export function shouldReturnPopupFocus(reason: string | undefined): boolean {
  return reason !== "outside-press";
}

/**
 * Restores focus to the element that opened a popup when it closes — except
 * for an outside press, which owns where focus goes.
 *
 * Pair this with `finalFocus="none"` on the popup content: the SDK then leaves
 * focus untouched on every close and this hook re-creates the default trigger
 * return for every dismissal except the outside press. Without this, an
 * editable DatePicker input regains focus on an outside press, re-opens the
 * popover from its `onFocus`, and keeps the ring painted forever.
 */
export function usePopupFocusReturn(
  options: UsePopupFocusReturnOptions = {}
) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const { beforeRestore, getTrigger } = options;

  const handleOpenChange = useCallback(
    (nextOpen: boolean, details?: PopupFocusChangeDetails) => {
      if (nextOpen) {
        const active =
          typeof document === "undefined" ? null : document.activeElement;
        triggerRef.current =
          getTrigger?.() ??
          (typeof HTMLElement !== "undefined" &&
          active instanceof HTMLElement &&
          active !== document.body
            ? active
            : null);
        return;
      }

      const trigger = triggerRef.current;
      triggerRef.current = null;
      if (!trigger?.isConnected || !shouldReturnPopupFocus(details?.reason)) {
        return;
      }

      queueMicrotask(() => {
        if (!trigger.isConnected) return;
        beforeRestore?.(trigger);
        trigger.focus({ preventScroll: true });
      });
    },
    [beforeRestore, getTrigger]
  );

  return { handleOpenChange };
}