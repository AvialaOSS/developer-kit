import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react", () => ({
  useRef: (current: unknown) => ({ current }),
  useCallback: (callback: unknown) => callback,
}));

import {
  shouldReturnPopupFocus,
  usePopupFocusReturn,
} from "./use-popup-focus-return";

class FakeHTMLElement {
  isConnected = true;
  focus = vi.fn();
}

const trigger = new FakeHTMLElement();
const body = new FakeHTMLElement();

/** Hand the DOM-shaped fake to the hook, which only needs focus/isConnected. */
const asHTMLElement = (element: FakeHTMLElement) =>
  element as unknown as HTMLElement;

describe("shouldReturnPopupFocus", () => {
  it("leaves focus alone only for an outside press", () => {
    expect(shouldReturnPopupFocus("outside-press")).toBe(false);
    expect(shouldReturnPopupFocus("escape-key")).toBe(true);
    expect(shouldReturnPopupFocus("trigger-press")).toBe(true);
    expect(shouldReturnPopupFocus("imperative")).toBe(true);
    expect(shouldReturnPopupFocus(undefined)).toBe(true);
  });
});

describe("usePopupFocusReturn", () => {
  beforeEach(() => {
    trigger.isConnected = true;
    trigger.focus.mockClear();
    vi.stubGlobal("document", {
      activeElement: body,
      body,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns focus to the captured trigger for a keyboard close", async () => {
    const beforeRestore = vi.fn();
    const { handleOpenChange } = usePopupFocusReturn({
      getTrigger: () => asHTMLElement(trigger),
      beforeRestore,
    });

    handleOpenChange(true, { reason: "trigger-focus" });
    handleOpenChange(false, { reason: "escape-key" });
    await Promise.resolve();

    // Keep fake DOM objects out of matcher arguments: when `HTMLElement` is
    // shimmed, Vitest treats them as real nodes and inspects attributes.
    expect(beforeRestore).toHaveBeenCalledTimes(1);
    expect(trigger.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("does not steal focus on an outside press", async () => {
    const beforeRestore = vi.fn();
    const { handleOpenChange } = usePopupFocusReturn({
      getTrigger: () => asHTMLElement(trigger),
      beforeRestore,
    });

    handleOpenChange(true, { reason: "trigger-press" });
    handleOpenChange(false, { reason: "outside-press" });
    await Promise.resolve();

    expect(beforeRestore).not.toHaveBeenCalled();
    expect(trigger.focus).not.toHaveBeenCalled();
  });

  it("falls back to the focused element when no trigger getter is given", async () => {
    const focused = new FakeHTMLElement();
    vi.stubGlobal("HTMLElement", FakeHTMLElement);
    (document as unknown as { activeElement: unknown }).activeElement = focused;
    const { handleOpenChange } = usePopupFocusReturn();

    handleOpenChange(true, { reason: "trigger-focus" });
    handleOpenChange(false, { reason: "imperative" });
    await Promise.resolve();

    // Remove the DOM shim before asserting so Vitest does not inspect the fake
    // through `HTMLElement` and call DOM-only methods on it.
    vi.unstubAllGlobals();

    expect(focused.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("drops a disconnected trigger instead of focusing it", async () => {
    const { handleOpenChange } = usePopupFocusReturn({
      getTrigger: () => asHTMLElement(trigger),
    });

    handleOpenChange(true, { reason: "trigger-press" });
    trigger.isConnected = false;
    handleOpenChange(false, { reason: "escape-key" });
    await Promise.resolve();

    expect(trigger.focus).not.toHaveBeenCalled();
  });
});
