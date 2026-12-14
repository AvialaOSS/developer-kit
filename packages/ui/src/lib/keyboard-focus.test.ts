import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeFocusRingGeometry,
  findTopLayerAncestor,
  isKeyboardNavigationKey,
  isTargetVisibleInView,
  isTextEditableElement,
} from "./keyboard-focus";

describe("keyboard-focus helpers", () => {
  it("detects text-editable inputs vs non-text controls", () => {
    expect(
      isTextEditableElement({ tagName: "TEXTAREA" } as unknown as EventTarget)
    ).toBe(true);
    expect(
      isTextEditableElement({
        tagName: "INPUT",
        type: "text",
      } as unknown as EventTarget)
    ).toBe(true);
    expect(
      isTextEditableElement({
        tagName: "INPUT",
        type: "search",
      } as unknown as EventTarget)
    ).toBe(true);
    expect(
      isTextEditableElement({
        tagName: "INPUT",
        type: "checkbox",
      } as unknown as EventTarget)
    ).toBe(false);
    expect(
      isTextEditableElement({
        tagName: "INPUT",
        type: "range",
      } as unknown as EventTarget)
    ).toBe(false);
    expect(
      isTextEditableElement({ tagName: "BUTTON" } as unknown as EventTarget)
    ).toBe(false);
    expect(
      isTextEditableElement({
        tagName: "DIV",
        getAttribute: (name: string) =>
          name === "contenteditable" ? "true" : null,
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

  it("computes concentric flush and expanded ring geometry", () => {
    const flush = computeFocusRingGeometry(
      { left: 100, top: 40, width: 80, height: 30 },
      { tl: 8, tr: 8, br: 8, bl: 8 }
    );
    expect(flush).toEqual({
      x: 100,
      y: 40,
      width: 80,
      height: 30,
      borderRadius: "8px 8px 8px 8px",
    });

    const expanded = computeFocusRingGeometry(
      { left: 100, top: 40, width: 80, height: 30 },
      { tl: 8, tr: 8, br: 8, bl: 8 },
      7
    );
    expect(expanded).toEqual({
      x: 93,
      y: 33,
      width: 94,
      height: 44,
      borderRadius: "15px 15px 15px 15px",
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

type FakeNode = {
  isConnected?: boolean;
  parentElement: FakeNode | null;
  rect: {
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
  };
  style: { position?: string; overflowX?: string; overflowY?: string };
  topLayer?: boolean;
  matches: (selector: string) => boolean;
  getBoundingClientRect: () => DOMRect;
};

function makeFakeNode(
  opts: Partial<{
    parentElement: FakeNode | null;
    rect: Partial<FakeNode["rect"]>;
    style: FakeNode["style"];
    topLayer: boolean;
    isConnected: boolean;
  }> = {}
): FakeNode {
  const rect = {
    left: 100,
    top: 100,
    right: 200,
    bottom: 130,
    width: 100,
    height: 30,
    ...opts.rect,
  };
  return {
    isConnected: opts.isConnected ?? true,
    parentElement: opts.parentElement ?? null,
    rect,
    style: opts.style ?? {},
    topLayer: opts.topLayer ?? false,
    matches: (selector: string) =>
      Boolean(opts.topLayer && selector.includes(":popover-open")),
    getBoundingClientRect: () => rect as DOMRect,
  };
}

describe("top-layer visibility and ancestor resolution", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("finds the nearest top-layer ancestor or returns null", () => {
    const docEl = makeFakeNode();
    vi.stubGlobal("document", { documentElement: docEl });

    const pageScroller = makeFakeNode({ parentElement: docEl });
    const modalContent = makeFakeNode({
      parentElement: pageScroller,
      topLayer: true,
    });
    const button = makeFakeNode({ parentElement: modalContent });
    const plainButton = makeFakeNode({ parentElement: pageScroller });

    expect(findTopLayerAncestor(button as unknown as Element)).toBe(
      modalContent
    );
    expect(findTopLayerAncestor(plainButton as unknown as Element)).toBeNull();
    expect(findTopLayerAncestor(null)).toBeNull();
  });

  it("stops visibility clipping at top-layer and fixed ancestors while keeping inner scroll clipping", () => {
    const docEl = makeFakeNode();
    vi.stubGlobal("document", { documentElement: docEl });
    vi.stubGlobal("window", { innerWidth: 1000, innerHeight: 800 });
    vi.stubGlobal("getComputedStyle", (el: FakeNode) => ({
      position: el.style.position ?? "static",
      overflowX: el.style.overflowX ?? "visible",
      overflowY: el.style.overflowY ?? "visible",
    }));

    // Outer page scroll container whose rect would clip a target at top: 100
    const outerScroll = makeFakeNode({
      parentElement: docEl,
      style: { overflowY: "auto" },
      rect: {
        left: 0,
        top: 300,
        right: 1000,
        bottom: 700,
        width: 1000,
        height: 400,
      },
    });

    // 1. Top-layer modal inside outerScroll: must NOT be clipped by outerScroll
    const modalTopLayer = makeFakeNode({
      parentElement: outerScroll,
      topLayer: true,
      rect: {
        left: 50,
        top: 50,
        right: 450,
        bottom: 350,
        width: 400,
        height: 300,
      },
    });
    const modalInnerScroll = makeFakeNode({
      parentElement: modalTopLayer,
      style: { overflowY: "auto" },
      rect: {
        left: 60,
        top: 120,
        right: 440,
        bottom: 260,
        width: 380,
        height: 140,
      },
    });
    const visibleInModal = makeFakeNode({
      parentElement: modalInnerScroll,
      rect: {
        left: 100,
        top: 140,
        right: 200,
        bottom: 170,
        width: 100,
        height: 30,
      },
    });
    const clippedInModal = makeFakeNode({
      parentElement: modalInnerScroll,
      rect: {
        left: 100,
        top: 270,
        right: 200,
        bottom: 300,
        width: 100,
        height: 30,
      },
    });

    expect(
      isTargetVisibleInView(
        visibleInModal as unknown as HTMLElement,
        visibleInModal.getBoundingClientRect()
      )
    ).toBe(true);
    expect(
      isTargetVisibleInView(
        clippedInModal as unknown as HTMLElement,
        clippedInModal.getBoundingClientRect()
      )
    ).toBe(false);

    // 2. Fixed-position overlay inside outerScroll: must NOT be clipped by outerScroll
    const fixedOverlay = makeFakeNode({
      parentElement: outerScroll,
      style: { position: "fixed" },
      rect: {
        left: 50,
        top: 50,
        right: 350,
        bottom: 250,
        width: 300,
        height: 200,
      },
    });
    const fixedChild = makeFakeNode({
      parentElement: fixedOverlay,
      rect: {
        left: 100,
        top: 100,
        right: 200,
        bottom: 130,
        width: 100,
        height: 30,
      },
    });
    expect(
      isTargetVisibleInView(
        fixedChild as unknown as HTMLElement,
        fixedChild.getBoundingClientRect()
      )
    ).toBe(true);
  });
});
