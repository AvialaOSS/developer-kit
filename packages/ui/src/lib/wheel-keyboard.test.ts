import { afterEach, describe, expect, it, vi } from "vitest";
import { createWheelTypeahead, resolveWheelPageTarget } from "./wheel-keyboard";

describe("wheel-keyboard", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("steps PageUp and PageDown by 5 items with clamping or looping", () => {
    expect(resolveWheelPageTarget("PageDown", 2, 24, false, 3, 1)).toBe(7);
    expect(resolveWheelPageTarget("PageDown", 21, 24, false, 3, 1)).toBe(23);
    expect(resolveWheelPageTarget("PageUp", 2, 24, false, 3, 1)).toBe(0);
    expect(resolveWheelPageTarget("PageDown", 26, 24, true, 3, 1)).toBe(31);
    expect(resolveWheelPageTarget("PageUp", 26, 24, true, 3, 1)).toBe(21);
  });

  it("supports multi-character and repeat-character typeahead", () => {
    vi.useFakeTimers();
    const ta = createWheelTypeahead(600);
    const hours = ["00", "01", "02", "10", "11", "14", "20"];

    expect(ta.push("1", hours, 0)).toBe(3);
    expect(ta.push("4", hours, 3)).toBe(5);

    vi.advanceTimersByTime(650);
    expect(ta.push("1", hours, 0)).toBe(3);
    expect(ta.push("1", hours, 3)).toBe(4);
    expect(ta.push("1", hours, 4)).toBe(5);
  });
});
