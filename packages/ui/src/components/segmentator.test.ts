import { describe, expect, it } from "vitest";
import {
  interpolateContinuousThumb,
  pickReleaseItemIndex,
  projectFlickCoord,
  rubberBand,
  stepSpring,
} from "../lib/segmentator-spring";
import {
  isSegmentatorDragPointer,
  metricsApproxEqual,
  type SegmentatorThumbMetrics,
} from "./segmentator";

describe("segmentator metricsApproxEqual", () => {
  const base: SegmentatorThumbMetrics = {
    x: 10,
    y: 20,
    width: 80,
    height: 40,
  };

  it("returns true for identical metrics", () => {
    expect(metricsApproxEqual(base, base)).toBe(true);
  });

  it("returns true within default epsilon", () => {
    expect(
      metricsApproxEqual(base, { x: 10.2, y: 20.3, width: 80.1, height: 40.4 })
    ).toBe(true);
  });

  it("returns false when x differs beyond epsilon", () => {
    expect(metricsApproxEqual(base, { ...base, x: 11 })).toBe(false);
  });

  it("returns false when width differs beyond epsilon", () => {
    expect(metricsApproxEqual(base, { ...base, width: 82 })).toBe(false);
  });

  it("accepts custom epsilon", () => {
    expect(metricsApproxEqual(base, { ...base, x: 13 }, 5)).toBe(true);
    expect(metricsApproxEqual(base, { ...base, x: 16 }, 5)).toBe(false);
  });
});

describe("isSegmentatorDragPointer", () => {
  it("returns true for touch", () => {
    expect(isSegmentatorDragPointer("touch")).toBe(true);
  });

  it("returns true for pen", () => {
    expect(isSegmentatorDragPointer("pen")).toBe(true);
  });

  it("returns true for mouse", () => {
    expect(isSegmentatorDragPointer("mouse")).toBe(true);
  });
});

describe("segmentator iOS spring physics", () => {
  const boxes = [
    { x: 4, y: 4, width: 60, height: 28, value: "a" },
    { x: 68, y: 4, width: 100, height: 28, value: "b" },
    { x: 172, y: 4, width: 80, height: 28, value: "c" },
  ];

  it("applies asymptotic rubber-band resistance past track ends", () => {
    expect(rubberBand(0, 80)).toBe(0);
    const small = rubberBand(20, 80);
    const large = rubberBand(200, 80);
    expect(small).toBeGreaterThan(0);
    expect(small).toBeLessThan(20);
    expect(large).toBeGreaterThan(small);
    expect(large).toBeLessThan(80);
    expect(rubberBand(-20, 80)).toBeCloseTo(-small, 6);
  });

  it("morphs width smoothly between adjacent segments and flips activeIndex at midpoint", () => {
    const mid = interpolateContinuousThumb(boxes, (34 + 118) / 2, "horizontal");
    expect(mid).not.toBeNull();
    expect(mid!.width).toBeCloseTo(80, 1);
    expect(mid!.scaleX).toBe(1);

    const pastMid = interpolateContinuousThumb(boxes, 80, "horizontal");
    expect(pastMid!.activeIndex).toBe(1);
  });

  it("stretches gently when rubber-banding past the leading or trailing edge", () => {
    const leading = interpolateContinuousThumb(boxes, 0, "horizontal");
    expect(leading!.activeIndex).toBe(0);
    expect(leading!.scaleX).toBeGreaterThan(1);
    expect(leading!.scaleY).toBeLessThan(1);
  });

  it("converges stepSpring cleanly to target", () => {
    let pos = 0;
    let vel = 0;
    for (let i = 0; i < 90; i++) {
      ({ pos, vel } = stepSpring(pos, vel, 100, 420, 32, 1 / 60));
    }
    expect(pos).toBeCloseTo(100, 1);
    expect(Math.abs(vel)).toBeLessThan(1);
  });

  it("projects flick velocity onto the target segment", () => {
    expect(projectFlickCoord(50, 400, 0.1)).toBeCloseTo(90, 5);
    expect(pickReleaseItemIndex(boxes, 55, 600, "horizontal")).toBe(1);
  });
});
