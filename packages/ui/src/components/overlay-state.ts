import { createContext } from "react";

/**
 * Elements whose `data-state` must flip synchronously when a popup closes.
 *
 * `@ui-sdk/core` starts its exit animation right after `onOpenChange(false)` by
 * measuring the animations already running on the content and backdrop. Spiral's
 * tokens CSS animates on Radix's `data-state="closed"`, which React would only
 * commit after the close handler returns — too late for that measurement. The
 * root wrappers therefore mirror `closed` onto these elements inside
 * `onOpenChange`, before the SDK measures them.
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