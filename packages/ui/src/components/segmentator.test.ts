import { describe, expect, it } from "vitest";
import {
  computeDetentDragThumb,
  pickReleaseDetentIndex,
  projectFlickCoord,
  resolveDetentIndex,
  rubberBand,
  stepSpring,
} from "../lib/segmentator-spring";
import {
  getPressedItemFromTarget,
  isSegmentatorDragPointer,
  metricsApproxEqual,
  segmentatorOwnerView,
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

  it("reads pointer capability from the given view, not the module global", () => {
    const coarse = {
      matchMedia: (query: string) => ({ matches: query.includes("coarse") }),
    } as unknown as Window;
    const fine = {
      matchMedia: () => ({ matches: false }),
    } as unknown as Window;
    expect(isSegmentatorDragPointer("", coarse)).toBe(true);
    expect(isSegmentatorDragPointer("", fine)).toBe(false);
  });
});

describe("getPressedItemFromTarget", () => {
  it("resolves the item from a target that is not an Element of this realm", () => {
    const item = { disabled: false };
    const target = {
      closest: (selector: string) =>
        selector === ".aviala-segmentator-item" ? item : null,
    };
    expect(getPressedItemFromTarget(target as unknown as EventTarget)).toBe(
      item
    );
  });

  it("returns null for targets without closest or for disabled items", () => {
    expect(getPressedItemFromTarget(null)).toBeNull();
    expect(getPressedItemFromTarget({} as unknown as EventTarget)).toBeNull();
    const disabled = { disabled: true };
    const target = { closest: () => disabled };
    expect(
      getPressedItemFromTarget(target as unknown as EventTarget)
    ).toBeNull();
  });
});

describe("segmentatorOwnerView", () => {
  it("returns the window that owns the node", () => {
    const view = {} as Window;
    const node = { ownerDocument: { defaultView: view } } as unknown as Node;
    expect(segmentatorOwnerView(node)).toBe(view);
  });

  it("returns null without a node or an owning document view", () => {
    expect(segmentatorOwnerView(null)).toBeNull();
    expect(segmentatorOwnerView(undefined)).toBeNull();
    expect(
      segmentatorOwnerView({
        ownerDocument: { defaultView: null },
      } as unknown as Node)
    ).toBeNull();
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

  it("applies border hysteresis in resolveDetentIndex to prevent seam chatter", () => {
    // Seam between boxes[0] (end 64) and boxes[1] (start 68) is 66; hysteresis = min(10, 100 * 0.14) = 10.
    expect(resolveDetentIndex(boxes, 70, 0, "horizontal")).toBe(0);
    expect(resolveDetentIndex(boxes, 76, 0, "horizontal")).toBe(1);
    // Moving back from index 1: hysteresis = min(10, 60 * 0.14) = 8.4 -> threshold 57.6.
    expect(resolveDetentIndex(boxes, 60, 1, "horizontal")).toBe(1);
    expect(resolveDetentIndex(boxes, 57, 1, "horizontal")).toBe(0);
  });

  it("anchors to the active detent with magnetic tug, lifted scale, and cross-axis follow when unclipped", () => {
    const tugged = computeDetentDragThumb({
      items: boxes,
      pointerMainCoord: 55,
      pointerCrossCoord: 30,
      currentActiveIndex: 0,
      direction: "horizontal",
      unclipped: true,
    });
    expect(tugged).not.toBeNull();
    expect(tugged!.activeIndex).toBe(0);
    expect(tugged!.crossed).toBe(false);
    expect(tugged!.width).toBe(60);
    expect(tugged!.x).toBeGreaterThan(4);
    expect(tugged!.x).toBeLessThanOrEqual(9);
    expect(tugged!.y).toBeGreaterThan(4);
    expect(tugged!.scaleX).toBeGreaterThanOrEqual(1.05);
    expect(tugged!.scaleY).toBeGreaterThan(1.1);
    expect(tugged!.contentOffsetX).toBeGreaterThan(0);
    expect(tugged!.contentOffsetX).toBeLessThanOrEqual(10);
    expect(tugged!.contentOffsetY).toBeGreaterThan(0);
    expect(tugged!.contentOffsetY).toBeLessThanOrEqual(3);
  });

  it("reports crossed and crossDirection when entering an adjacent detent", () => {
    const crossed = computeDetentDragThumb({
      items: boxes,
      pointerMainCoord: 90,
      pointerCrossCoord: 18,
      currentActiveIndex: 0,
      direction: "horizontal",
      unclipped: true,
    });
    expect(crossed!.activeIndex).toBe(1);
    expect(crossed!.crossed).toBe(true);
    expect(crossed!.crossDirection).toBe(1);
    expect(crossed!.width).toBe(100);
  });

  it("keeps clipped drag inside bounds without cross-axis drift when overflowing", () => {
    const clipped = computeDetentDragThumb({
      items: boxes,
      pointerMainCoord: 40,
      pointerCrossCoord: 40,
      currentActiveIndex: 0,
      direction: "horizontal",
      unclipped: false,
    });
    expect(clipped!.y).toBe(4);
    expect(clipped!.scaleX).toBeLessThanOrEqual(1.02);
    expect(clipped!.scaleY).toBeLessThan(1);
    expect(clipped!.contentOffsetY).toBe(0);
  });

  it("stretches gently when rubber-banding past the leading or trailing edge", () => {
    const leading = computeDetentDragThumb({
      items: boxes,
      pointerMainCoord: -30,
      pointerCrossCoord: 18,
      currentActiveIndex: 0,
      direction: "horizontal",
      unclipped: true,
    });
    expect(leading!.activeIndex).toBe(0);
    expect(leading!.x).toBeLessThan(4);
    expect(leading!.scaleX).toBeGreaterThan(1.05);

    const extremeLeading = computeDetentDragThumb({
      items: boxes,
      pointerMainCoord: -500,
      pointerCrossCoord: 18,
      currentActiveIndex: 0,
      direction: "horizontal",
      unclipped: true,
    });
    expect(Math.abs(extremeLeading!.x - boxes[0].x)).toBeLessThanOrEqual(16);

    const extremeTrailing = computeDetentDragThumb({
      items: boxes,
      pointerMainCoord: 800,
      pointerCrossCoord: 18,
      currentActiveIndex: 2,
      direction: "horizontal",
      unclipped: true,
    });
    expect(Math.abs(extremeTrailing!.x - boxes[2].x)).toBeLessThanOrEqual(16);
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

  it("commits activeIndex on slow release and advances on brisk flick", () => {
    expect(projectFlickCoord(50, 400, 0.1)).toBeCloseTo(90, 5);
    expect(pickReleaseDetentIndex(boxes, 0, 180, "horizontal")).toBe(0);
    expect(pickReleaseDetentIndex(boxes, 0, 600, "horizontal")).toBe(1);
    expect(pickReleaseDetentIndex(boxes, 2, 800, "horizontal")).toBe(2);
    expect(pickReleaseDetentIndex(boxes, 2, -320, "horizontal")).toBe(1);
  });
});
