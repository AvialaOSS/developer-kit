import { createContext } from "react";

/**
 * Elements whose `data-state` must be mirrored synchronously when a popup opens
 * or closes.
 *
 * `@ui-sdk/core` starts its exit animation right after `onOpenChange(false)` by
 * measuring the animations already running on the content and backdrop. Spiral's
 * tokens CSS animates on Radix's `data-state="closed"`, which React would only
 * commit after the close handler returns — too late for that measurement. The
 * root wrappers therefore mirror `closed` onto these elements inside
 * `onOpenChange`, before the SDK measures them. `openOverlaySynchronously`
 * mirrors the other direction for content the SDK keeps mounted while closed.
 */
export type OverlayStateHandle = {
  content: HTMLElement | null;
  backdrop: HTMLElement | null;
};

export type OverlayStateRef = {
  current: OverlayStateHandle;
};

export const OverlayStateContext = createContext<OverlayStateRef | null>(null);

export function closeOverlaySynchronously(
  handle: OverlayStateRef | null | undefined
) {
  const state = handle?.current;
  state?.content?.setAttribute("data-state", "closed");
  state?.backdrop?.setAttribute("data-state", "closed");
}

/**
 * Mirrors the open state onto kept-mounted content before `@ui-sdk/core`
 * reveals it.
 *
 * Tooltip content stays in the page while closed (`present: () => true`), so
 * `[data-state="closed"]` exit rules still match on the frame between the SDK
 * removing `hidden` / calling `showPopover()` and React committing the open
 * `data-state`. The browser paints that frame with the exit animation
 * (opacity 1 → 0, full scale), then the enter animation restarts — a visible
 * flash on every hover. `onOpenChange(true)` runs before the SDK shows the
 * popup, so writing the open state here makes the first painted frame the
 * enter animation instead.
 *
 * React has already committed the open state for controlled opens, so this
 * only fills the gap for uncontrolled ones. A state React committed is left
 * untouched (a warm re-open commits `instant-open` before the SDK shows it).
 */
export function openOverlaySynchronously(
  handle: OverlayStateRef | null | undefined,
  state: "open" | "delayed-open" | "instant-open"
) {
  const content = handle?.current.content;
  if (!content) return;
  const current = content.getAttribute("data-state");
  if (current === null || current === "closed") {
    content.setAttribute("data-state", state);
  }
}
