import { describe, expect, it } from "vitest";
import {
  computeFocusRingGeometry,
  isKeyboardNavigationKey,
  isTextEditableElement,
} from "./keyboard-focus";

describe("keyboard-focus helpers", () => {
  it("detects text-editable inputs vs non-text controls", () => {
    expect(isTextEditableElement({ tagName: "TEXTAREA" } as unknown as EventTarget)).toBe(true);
    expect(isTextEditableElement({ tagName: "INPUT", type: "text" } as unknown as EventTarget)).toBe(true);
    expect(isTextEditableElement({ tagName: "INPUT", type: "search" } as unknown as EventTarget)).toBe(true);
    expect(isTextEditableElement({ tagName: "INPUT", type: "checkbox" } as unknown as EventTarget)).toBe(false);
    expect(isTextEditableElement({ tagName: "INPUT", type: "range" } as unknown as EventTarget)).toBe(false);
    expect(isTextEditableElement({ tagName: "BUTTON" } as unknown as EventTarget)).toBe(false);
    expect(
      isTextEditableElement({
        tagName: "DIV",
        getAttribute: (name: string) => (name === "contenteditable" ? "true" : null),
      } as unknown as EventTarget)
    ).toBe(true);
  });

  it("classifies navigation keys separately from character typing keys", () => {
    expect(isKeyboardNavigationKey("Tab")).toBe(true);
    expect(isKeyboardNavigationKey("ArrowDown")).toBe(true);
    expect(isKeyboardNavigationKey("PageUp")).toBe(true);
    expect(isKeyboardNavigationKey("Escape")).toBe(true);
    expect(isKeyboardNavigationKey("a")).toBe(false);
    expect(isKeyboardNavigationKey("Enter")).toBe(false);
  });

  it("computes concentric expanded ring geometry", () => {
    const geom = computeFocusRingGeometry(
      { left: 100, top: 40, width: 80, height: 30 },
      { tl: 8, tr: 8, br: 8, bl: 8 },
      2
    );
    expect(geom).toEqual({
      x: 98,
      y: 38,
      width: 84,
      height: 34,
      borderRadius: "10px 10px 10px 10px",
    });

    const pill = computeFocusRingGeometry(
      { left: 10, top: 10, width: 32, height: 32 },
      { tl: 99, tr: 99, br: 99, bl: 99 },
      2
    );
    expect(pill.borderRadius).toBe("18px 18px 18px 18px");

    const zero = computeFocusRingGeometry(
      { left: 10, top: 10, width: 40, height: 20 },
      { tl: 0, tr: 0, br: 0, bl: 0 },
      2
    );
    expect(zero.borderRadius).toBe("4px 4px 4px 4px");
  });
});
