import {
  SegmentedControl,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { cloneAvialaIconElement } from "../lib/clone-aviala-icon";
import { cn } from "../lib/utils";
import { useThemeLayoutKey } from "../theme/theme-provider";
import { typographyVariants } from "./typography";

/** Figma Components → Basic Input → Segmentator */
export type SegmentatorMode = "nested" | "tiled";
export type SegmentatorDirection = "horizontal" | "vertical";
/** Figma `Style` — themed highlight vs neutral normal style */
export type SegmentatorAppearance = "themed" | "normal";

type SegmentatorContextValue = {
  mode: SegmentatorMode;
  appearance: SegmentatorAppearance;
  allRound: boolean;
  consumeClickRef: RefObject<boolean>;
};

const SegmentatorContext = createContext<SegmentatorContextValue | null>(null);

function useSegmentatorContext() {
  const ctx = useContext(SegmentatorContext);
  if (!ctx) {
    throw new Error("SegmentatorItem must be used within SegmentatorGroup");
  }
  return ctx;
}

function renderIcon(node: ReactNode): ReactNode {
  if (!node) return null;
  const content = cloneAvialaIconElement(node, {
    level: "text",
    biggerSize: true,
  });

  return <span className="aviala-segmentator-item__icon">{content}</span>;
}

function useSegmentatorState(
  value: string | undefined,
  defaultValue: string | undefined,
  onValueChange?: (value: string) => void
) {
  const [internal, setInternal] = useState(defaultValue ?? "");
  const isControlled = value !== undefined;
  const current = isControlled ? value : internal;

  const setValue = useCallback(
    (next: string) => {
      if (!isControlled) setInternal(next);
      onValueChange?.(next);
    },
    [isControlled, onValueChange]
  );

  return [current, setValue] as const;
}

export type SegmentatorThumbMetrics = {
  x: number;
  y: number;
  width: number;
  height: number;
};

const SEGMENTATOR_DRAG_THRESHOLD_PX = 4;
/** Max finger-follow offset while stuck on an item (px), keeps drag feeling tactile. */
const SEGMENTATOR_STICKY_OFFSET_PX = 10;
/** If a drag update jumps farther than this, animate instead of teleporting. */
const SEGMENTATOR_DRAG_ANIMATE_JUMP_PX = 6;
const SEGMENTATOR_HAPTIC_PRESS_PATTERN = [20, 30, 15] as const;
const SEGMENTATOR_HAPTIC_SELECT_MS = 16;

function getPressedItemFromTarget(
  target: EventTarget | null
): HTMLButtonElement | null {
  if (!(target instanceof Element)) return null;
  const item = target.closest<HTMLButtonElement>(".aviala-segmentator-item");
  if (!item || item.disabled) return null;
  return item;
}

function triggerSegmentatorHaptic(kind: "press" | "select") {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.vibrate !== "function"
  )
    return;

  try {
    if (kind === "press") {
      navigator.vibrate([...SEGMENTATOR_HAPTIC_PRESS_PATTERN]);
    } else {
      navigator.vibrate(SEGMENTATOR_HAPTIC_SELECT_MS);
    }
  } catch {
    // Vibration API is unavailable on iOS Safari and may be blocked without user gesture.
  }
}

type SegmentatorDragState = {
  pressing: boolean;
  active: boolean;
};

type SegmentatorPointerDrag = {
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
  fallback: SegmentatorThumbMetrics;
  previewValue: string | null;
  lastMetrics?: SegmentatorThumbMetrics;
  /** While settling onto a new item, keep writes animated so live offset can't cut the snap. */
  snapUntil?: number;
  cleanupWindowListeners?: () => void;
};

/** Geometry (x/y/width/height) is always written imperatively — React must not own those. */
function buildThumbStyle(): CSSProperties {
  return {
    position: "absolute",
    top: 0,
    left: 0,
    pointerEvents: "none",
    zIndex: 0,
    transformOrigin: "center center",
  };
}

export function isSegmentatorDragPointer(pointerType: string): boolean {
  if (pointerType === "touch" || pointerType === "pen") return true;
  if (typeof window === "undefined") return false;
  return window.matchMedia("(hover: none), (pointer: coarse)").matches;
}

function getEnabledSegmentatorItems(group: HTMLElement): HTMLButtonElement[] {
  return Array.from(
    group.querySelectorAll<HTMLButtonElement>(
      ".aviala-segmentator-item:not(:disabled)"
    )
  );
}

/**
 * Imperatively toggle the drag-preview highlight on items.
 * Mirrors the command-only philosophy of writeThumbMetrics — drag preview must
 * not go through React state/context, otherwise every item re-renders per crossing.
 */
function applyDragPreview(
  group: HTMLElement,
  activeItem: HTMLButtonElement | null
) {
  const items = getEnabledSegmentatorItems(group);
  for (const item of items) {
    if (item === activeItem) {
      item.setAttribute("data-drag-preview", "true");
    } else {
      item.removeAttribute("data-drag-preview");
    }
  }
}

/** Layout offset of `el` relative to `ancestor`'s padding edge (ignores CSS transforms). */
function offsetRelativeTo(
  el: HTMLElement,
  ancestor: HTMLElement
): { x: number; y: number } {
  if (el.offsetParent === ancestor) {
    return { x: el.offsetLeft, y: el.offsetTop };
  }

  // A transformed ancestor (Popover enter scale) becomes offsetParent and skips `group`.
  const shared = el.offsetParent;
  if (shared && ancestor.offsetParent === shared) {
    return {
      x: el.offsetLeft - ancestor.offsetLeft - ancestor.clientLeft,
      y: el.offsetTop - ancestor.offsetTop - ancestor.clientTop,
    };
  }

  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== ancestor) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  if (node === ancestor) {
    return { x, y };
  }

  const groupRect = ancestor.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();
  const scaleX =
    ancestor.offsetWidth > 0 ? groupRect.width / ancestor.offsetWidth : 1;
  const scaleY =
    ancestor.offsetHeight > 0 ? groupRect.height / ancestor.offsetHeight : 1;
  return {
    x: scaleX === 0 ? 0 : (elRect.left - groupRect.left) / scaleX,
    y: scaleY === 0 ? 0 : (elRect.top - groupRect.top) / scaleY,
  };
}

function measureItemThumbMetrics(
  item: HTMLButtonElement,
  group: HTMLElement
): SegmentatorThumbMetrics {
  const { x, y } = offsetRelativeTo(item, group);
  // Absolute thumb lives in the group's padding box — include scroll offsets.
  return {
    x: x + group.scrollLeft,
    y: y + group.scrollTop,
    width: item.offsetWidth,
    height: item.offsetHeight,
  };
}

function syncSegmentatorOverflowing(group: HTMLElement) {
  const vertical = group.getAttribute("data-direction") === "vertical";
  const overflowing = vertical
    ? group.scrollHeight > group.clientHeight + 1
    : group.scrollWidth > group.clientWidth + 1;
  if (overflowing) {
    group.setAttribute("data-overflowing", "true");
  } else {
    group.removeAttribute("data-overflowing");
  }
  return overflowing;
}

function isSegmentatorOverflowing(group: HTMLElement | null): boolean {
  return group?.getAttribute("data-overflowing") === "true";
}

function findItemAtClientX(
  items: HTMLButtonElement[],
  clientX: number
): HTMLButtonElement | null {
  for (const item of items) {
    const rect = item.getBoundingClientRect();
    if (clientX >= rect.left && clientX <= rect.right) return item;
  }

  let nearest: HTMLButtonElement | null = null;
  let minDistance = Number.POSITIVE_INFINITY;

  for (const item of items) {
    const rect = item.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const distance = Math.abs(clientX - center);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = item;
    }
  }

  return nearest;
}

function findItemAtClientY(
  items: HTMLButtonElement[],
  clientY: number
): HTMLButtonElement | null {
  for (const item of items) {
    const rect = item.getBoundingClientRect();
    if (clientY >= rect.top && clientY <= rect.bottom) return item;
  }

  let nearest: HTMLButtonElement | null = null;
  let minDistance = Number.POSITIVE_INFINITY;

  for (const item of items) {
    const rect = item.getBoundingClientRect();
    const center = rect.top + rect.height / 2;
    const distance = Math.abs(clientY - center);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = item;
    }
  }

  return nearest;
}

function getItemCenterX(item: HTMLButtonElement): number {
  const rect = item.getBoundingClientRect();
  return rect.left + rect.width / 2;
}

function getItemCenterY(item: HTMLButtonElement): number {
  const rect = item.getBoundingClientRect();
  return rect.top + rect.height / 2;
}

/**
 * Map finger onto the nearest item, with a small tactile offset while stuck.
 * Crossing items is a discrete jump in metrics — callers should animate those.
 * Edge limits only apply on the first/last item (outward side); mid-track sticky
 * offset stays free.
 */
function computeDragThumbMetrics(
  group: HTMLElement,
  items: HTMLButtonElement[],
  clientX: number,
  clientY: number,
  fallback: SegmentatorThumbMetrics,
  direction: SegmentatorDirection
): { metrics: SegmentatorThumbMetrics; item: HTMLButtonElement | null } {
  if (items.length === 0) {
    return { metrics: fallback, item: null };
  }

  const vertical = direction === "vertical";
  const item = vertical
    ? findItemAtClientY(items, clientY)
    : findItemAtClientX(items, clientX);
  if (!item) {
    return { metrics: fallback, item: null };
  }

  const base = measureItemThumbMetrics(item, group);
  const isFirst = item === items[0];
  const isLast = item === items[items.length - 1];

  if (vertical) {
    const center = getItemCenterY(item);
    const rawOffset = Math.max(
      -SEGMENTATOR_STICKY_OFFSET_PX,
      Math.min(SEGMENTATOR_STICKY_OFFSET_PX, clientY - center)
    );
    let y = base.y + rawOffset;
    if (isFirst && y < base.y) y = base.y;
    if (isLast && y > base.y) y = base.y;
    return { metrics: { ...base, y }, item };
  }

  const center = getItemCenterX(item);
  const rawOffset = Math.max(
    -SEGMENTATOR_STICKY_OFFSET_PX,
    Math.min(SEGMENTATOR_STICKY_OFFSET_PX, clientX - center)
  );
  let x = base.x + rawOffset;
  if (isFirst && x < base.x) x = base.x;
  if (isLast && x > base.x) x = base.x;

  return {
    metrics: {
      ...base,
      x,
    },
    item,
  };
}

function applyThumbMetrics(
  el: HTMLSpanElement,
  metrics: SegmentatorThumbMetrics,
  instant = false
) {
  if (instant) {
    el.setAttribute("data-instant", "true");
  } else {
    el.removeAttribute("data-instant");
  }
  el.style.width = `${metrics.width}px`;
  el.style.height = `${metrics.height}px`;
  el.style.setProperty("--segmentator-thumb-x", `${metrics.x}px`);
  el.style.setProperty("--segmentator-thumb-y", `${metrics.y}px`);
  if (instant) {
    // Flush the instant paint, then leave data-instant on only if the caller
    // keeps it (drag session). Default: clear so settle animations can run.
    void el.offsetWidth;
    el.removeAttribute("data-instant");
  }
}

/** Drag-follow write: keep transitions off for the whole gesture (no per-frame toggle). */
function applyThumbMetricsLive(
  el: HTMLSpanElement,
  metrics: SegmentatorThumbMetrics
) {
  el.setAttribute("data-instant", "true");
  el.style.width = `${metrics.width}px`;
  el.style.height = `${metrics.height}px`;
  el.style.setProperty("--segmentator-thumb-x", `${metrics.x}px`);
  el.style.setProperty("--segmentator-thumb-y", `${metrics.y}px`);
}

export function metricsApproxEqual(
  a: SegmentatorThumbMetrics,
  b: SegmentatorThumbMetrics,
  epsilon = 0.5
) {
  return (
    Math.abs(a.x - b.x) < epsilon &&
    Math.abs(a.y - b.y) < epsilon &&
    Math.abs(a.width - b.width) < epsilon &&
    Math.abs(a.height - b.height) < epsilon
  );
}

function useSegmentatorThumb(
  groupRef: RefObject<HTMLDivElement | null>,
  selectedValue: string | undefined,
  layoutKey: string | null,
  dragState: SegmentatorDragState
) {
  const thumbElRef = useRef<HTMLSpanElement | null>(null);
  const metricsRef = useRef<SegmentatorThumbMetrics | null>(null);
  const dragStateRef = useRef(dragState);
  const [thumb, setThumb] = useState<SegmentatorThumbMetrics | null>(null);
  const isInitialMount = useRef(true);

  dragStateRef.current = dragState;

  const measureThumb = useCallback((): SegmentatorThumbMetrics | null => {
    const group = groupRef.current;
    if (!group) return null;

    const selected = group.querySelector<HTMLButtonElement>(
      '.aviala-segmentator-item[data-selected="true"]'
    );
    if (!selected) return null;

    return measureItemThumbMetrics(selected, group);
  }, [groupRef]);

  const syncThumb = useCallback(
    (metrics: SegmentatorThumbMetrics, instant = false) => {
      metricsRef.current = metrics;
      setThumb(metrics);
      const el = thumbElRef.current;
      if (el) applyThumbMetrics(el, metrics, instant);
    },
    []
  );

  /** Imperative-only write — safe during drag (avoids React style thrashing / flicker). */
  const writeThumbMetrics = useCallback(
    (metrics: SegmentatorThumbMetrics, instant = false) => {
      metricsRef.current = metrics;
      const el = thumbElRef.current;
      if (el) applyThumbMetrics(el, metrics, instant);
    },
    []
  );

  /** Continuous drag follow — transitions stay disabled until gesture ends. */
  const writeThumbMetricsLive = useCallback(
    (metrics: SegmentatorThumbMetrics) => {
      metricsRef.current = metrics;
      const el = thumbElRef.current;
      if (el) applyThumbMetricsLive(el, metrics);
    },
    []
  );

  const remeasureThumb = useCallback(() => {
    if (dragStateRef.current.pressing || dragStateRef.current.active) return;

    const metrics = measureThumb();
    if (!metrics) return;

    syncThumb(metrics, true);
  }, [measureThumb, syncThumb]);

  const onThumbRef = useCallback((node: HTMLSpanElement | null) => {
    thumbElRef.current = node;
    if (node && metricsRef.current && isInitialMount.current) {
      applyThumbMetrics(node, metricsRef.current, true);
      isInitialMount.current = false;
    }
  }, []);

  useLayoutEffect(() => {
    // Press/drag owns the thumb via writeThumbMetrics — do not sync from React here.
    if (dragState.pressing || dragState.active) return;

    const group = groupRef.current;
    if (group) {
      const selected = group.querySelector<HTMLButtonElement>(
        '.aviala-segmentator-item[data-selected="true"]'
      );
      if (selected && !isInitialMount.current) {
        selected.scrollIntoView({
          inline: "nearest",
          block: "nearest",
          behavior: "smooth",
        });
      }
    }

    const next = measureThumb();
    if (!next) return;

    const el = thumbElRef.current;

    if (isInitialMount.current) {
      metricsRef.current = next;
      setThumb(next);
      if (el) {
        applyThumbMetrics(el, next, true);
        isInitialMount.current = false;
      }
      return;
    }

    if (!el) {
      syncThumb(next, true);
      return;
    }

    const startMetrics = metricsRef.current ?? next;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      syncThumb(next, true);
      return;
    }

    if (metricsApproxEqual(startMetrics, next)) {
      // Already targeting this geometry (e.g., press started the slide). Do not
      // re-apply with data-instant — that forced the in-flight transition to finish
      // the moment the finger lifted.
      metricsRef.current = next;
      setThumb(next);
      return;
    }

    syncThumb(next, false);
  }, [
    selectedValue,
    measureThumb,
    syncThumb,
    dragState.active,
    dragState.pressing,
    groupRef,
  ]);

  useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    const updateOverflowAndThumb = () => {
      syncSegmentatorOverflowing(group);
      remeasureThumb();
    };

    updateOverflowAndThumb();

    const observer = new ResizeObserver(() => {
      updateOverflowAndThumb();
    });
    observer.observe(group);

    const items = group.querySelectorAll(".aviala-segmentator-item");
    items.forEach((item) => observer.observe(item));

    const onScroll = () => {
      syncSegmentatorOverflowing(group);
      remeasureThumb();
    };
    group.addEventListener("scroll", onScroll, { passive: true });

    const overlaySurface = group.closest(".aviala-popover-content__surface");
    const onOverlayAnimationEnd = (event: Event) => {
      if (event.target !== overlaySurface) return;
      updateOverflowAndThumb();
    };
    overlaySurface?.addEventListener("animationend", onOverlayAnimationEnd);

    const layoutObserver = new MutationObserver(() => {
      requestAnimationFrame(updateOverflowAndThumb);
    });
    layoutObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-density", "data-mode"],
    });

    return () => {
      observer.disconnect();
      layoutObserver.disconnect();
      group.removeEventListener("scroll", onScroll);
      overlaySurface?.removeEventListener(
        "animationend",
        onOverlayAnimationEnd
      );
    };
  }, [groupRef, remeasureThumb]);

  // ThemeProvider applies density/mode in useLayoutEffect on ancestors; remeasure after
  // layout settles so thumb width/height match the updated item metrics.
  useEffect(() => {
    if (!layoutKey) return;
    const frame = requestAnimationFrame(() => {
      remeasureThumb();
    });
    return () => cancelAnimationFrame(frame);
  }, [layoutKey, remeasureThumb]);

  return { thumb, onThumbRef, writeThumbMetrics, writeThumbMetricsLive };
}

export type SegmentatorGroupProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "defaultValue" | "onChange"
> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  mode?: SegmentatorMode;
  /** Figma `direction` — horizontal (default) or vertical stack. */
  direction?: SegmentatorDirection;
  /** Figma `Style` — themed highlight (default) or neutral normal style. */
  appearance?: SegmentatorAppearance;
  allRound?: boolean;
  /** When true, the group fills its container and items split the main axis equally. */
  equalWidth?: boolean;
  disabled?: boolean;
};

type SegmentatorGroupRootProps = {
  value?: string;
  disabled?: boolean;
  direction: SegmentatorDirection;
  setValue: (value: string) => void;
  children?: ReactNode;
} & Record<string, any>;

/**
 * The SDK segmented-control owns selection, roving focus and form semantics.
 * Spiral keeps its own DOM contract and drag-to-select gesture on this root.
 */
function SegmentatorGroupRoot({
  value,
  disabled,
  direction,
  setValue,
  children,
  ...elementProps
}: SegmentatorGroupRootProps) {
  const { appearance, consumeClickRef } = useSegmentatorContext();
  const groupRef = useRef<HTMLDivElement>(null);
  const layoutKey = useThemeLayoutKey();
  const pointerDragRef = useRef<SegmentatorPointerDrag | null>(null);
  const [dragState, setDragState] = useState<SegmentatorDragState>({
    pressing: false,
    active: false,
  });
  const { thumb, onThumbRef, writeThumbMetrics, writeThumbMetricsLive } =
    useSegmentatorThumb(groupRef, value, layoutKey, dragState);

  const elementRef = elementProps.ref as Ref<HTMLDivElement> | undefined;
  const mergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      groupRef.current = node;
      if (typeof elementRef === "function") elementRef(node);
      else if (elementRef) {
        (elementRef as { current: HTMLDivElement | null }).current = node;
      }
    },
    [elementRef]
  );

  const resetPointerInteraction = useCallback(() => {
    pointerDragRef.current?.cleanupWindowListeners?.();
    pointerDragRef.current = null;
    setDragState({ pressing: false, active: false });
    const group = groupRef.current;
    if (group) {
      applyDragPreview(group, null);
    }
    const thumbEl = group?.querySelector<HTMLSpanElement>(
      ".aviala-segmentator-thumb"
    );
    if (thumbEl) {
      thumbEl.removeAttribute("data-pressing");
      // Leave data-instant cleared so the settle animation can run.
      thumbEl.removeAttribute("data-instant");
    }
  }, []);

  const finishPointerInteraction = useCallback(
    (pointerId: number) => {
      const drag = pointerDragRef.current;
      const group = groupRef.current;
      if (!drag || drag.pointerId !== pointerId || !group) return;

      drag.cleanupWindowListeners?.();
      drag.cleanupWindowListeners = undefined;

      if (group.hasPointerCapture(pointerId)) {
        group.releasePointerCapture(pointerId);
      }

      if (drag.moved) {
        consumeClickRef.current = true;
        const nextValue = drag.previewValue ?? value;
        if (nextValue) {
          setValue(nextValue);
        }
      } else if (drag.previewValue && drag.previewValue !== value) {
        consumeClickRef.current = true;
        setValue(drag.previewValue);
      }

      resetPointerInteraction();
    },
    [resetPointerInteraction, setValue, value, consumeClickRef]
  );

  const updateDragThumb = useCallback(
    (clientX: number, clientY: number) => {
      const group = groupRef.current;
      const drag = pointerDragRef.current;
      if (!group || !drag) return null;

      const items = getEnabledSegmentatorItems(group);
      if (items.length === 0) return null;

      const fallback =
        drag.fallback ??
        (() => {
          const selected = group.querySelector<HTMLButtonElement>(
            '.aviala-segmentator-item[data-selected="true"]'
          );
          if (selected) return measureItemThumbMetrics(selected, group);
          return measureItemThumbMetrics(items[0], group);
        })();

      const { metrics, item } = computeDragThumbMetrics(
        group,
        items,
        clientX,
        clientY,
        fallback,
        direction
      );
      const nextPreviewValue = item?.dataset.value ?? drag.previewValue;
      const itemChanged =
        !!nextPreviewValue && nextPreviewValue !== drag.previewValue;

      if (itemChanged) {
        triggerSegmentatorHaptic("select");
        // Hold animated writes long enough for the cross-item settle to play.
        drag.snapUntil = performance.now() + 540;
        if (item) {
          applyDragPreview(group, item);
        }
      }
      drag.previewValue = nextPreviewValue;

      const prev = drag.lastMetrics;
      const jumpDistance = prev
        ? Math.abs(metrics.x - prev.x) +
          Math.abs(metrics.y - prev.y) +
          Math.abs(metrics.width - prev.width) +
          Math.abs(metrics.height - prev.height)
        : Number.POSITIVE_INFINITY;
      const settling = performance.now() < (drag.snapUntil ?? 0);
      const shouldAnimate =
        itemChanged ||
        settling ||
        jumpDistance >= SEGMENTATOR_DRAG_ANIMATE_JUMP_PX;

      drag.lastMetrics = metrics;

      if (shouldAnimate) {
        writeThumbMetrics(metrics, false);
      } else {
        writeThumbMetricsLive(metrics);
      }
      return item;
    },
    [direction, writeThumbMetrics, writeThumbMetricsLive]
  );

  const attachWindowDragListeners = useCallback(
    (pointerId: number) => {
      const onPointerMove = (event: PointerEvent) => {
        const drag = pointerDragRef.current;
        if (!drag || drag.pointerId !== pointerId) return;

        const delta =
          direction === "vertical"
            ? Math.abs(event.clientY - drag.startY)
            : Math.abs(event.clientX - drag.startX);
        if (delta < SEGMENTATOR_DRAG_THRESHOLD_PX) {
          return;
        }

        if (!drag.moved) {
          drag.moved = true;
          setDragState({ pressing: true, active: true });
        }
        event.preventDefault();
        updateDragThumb(event.clientX, event.clientY);
      };

      const onPointerEnd = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        finishPointerInteraction(event.pointerId);
      };

      window.addEventListener("pointermove", onPointerMove, {
        capture: true,
        passive: false,
      });
      window.addEventListener("pointerup", onPointerEnd, { capture: true });
      window.addEventListener("pointercancel", onPointerEnd, {
        capture: true,
      });

      return () => {
        window.removeEventListener("pointermove", onPointerMove, {
          capture: true,
        });
        window.removeEventListener("pointerup", onPointerEnd, {
          capture: true,
        });
        window.removeEventListener("pointercancel", onPointerEnd, {
          capture: true,
        });
      };
    },
    [direction, finishPointerInteraction, updateDragThumb]
  );

  const finishPointerDrag = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      finishPointerInteraction(event.pointerId);
    },
    [finishPointerInteraction]
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || !isSegmentatorDragPointer(event.pointerType)) return;
    // When overflowing on the main axis, pan owns the gesture — keep tap-to-select only.
    if (isSegmentatorOverflowing(groupRef.current)) return;

    const pressedItem = getPressedItemFromTarget(event.target);
    if (!pressedItem) return;

    const group = groupRef.current;
    if (!group) return;

    const metrics = measureItemThumbMetrics(pressedItem, group);
    const pressedValue = pressedItem.dataset.value ?? value ?? null;

    triggerSegmentatorHaptic("press");
    event.preventDefault();

    const drag: SegmentatorPointerDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      fallback: metrics,
      previewValue: pressedValue,
      lastMetrics: metrics,
    };
    pointerDragRef.current = drag;
    drag.cleanupWindowListeners = attachWindowDragListeners(event.pointerId);

    // Animate onto the pressed item (including when it wasn't selected), and
    // let press-scale transition run — do not use live/instant writes here.
    writeThumbMetrics(metrics, false);
    applyDragPreview(group, pressedItem);
    setDragState({ pressing: true, active: false });
    group.setPointerCapture(event.pointerId);
  };

  const {
    ref: elementRefProp,
    children: _children,
    onKeyDown: userOnKeyDown,
    ...domProps
  } = elementProps;
  const groupMode = domProps["data-mode"] as SegmentatorMode;
  const groupAllRound = domProps["data-all-round"] as string;
  const thumbStyle: CSSProperties | undefined = thumb
    ? buildThumbStyle()
    : undefined;

  /**
   * The SDK radio group answers arrow keys on both axes; Spiral also offers the
   * first/last shortcut that its roving-focus model had.
   */
  const handleGroupKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    userOnKeyDown?.(event);
    if (disabled || event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== "Home" && event.key !== "End") return;

    const group = groupRef.current;
    if (!group) return;
    const items = getEnabledSegmentatorItems(group);
    if (items.length === 0) return;

    event.preventDefault();
    const nextItem =
      event.key === "Home" ? items[0] : items[items.length - 1];
    nextItem.focus();
    const nextValue = nextItem.dataset.value;
    if (nextValue) setValue(nextValue);
  };

  return (
    <div
      {...domProps}
      ref={mergedRef}
      data-dragging={dragState.active ? "true" : undefined}
      data-pressing={dragState.pressing ? "true" : undefined}
      onKeyDown={handleGroupKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={finishPointerDrag}
      onPointerCancel={finishPointerDrag}
      onLostPointerCapture={finishPointerDrag}
    >
      {children}
      {thumb && (
        <span
          ref={onThumbRef}
          aria-hidden
          className="aviala-segmentator-thumb"
          data-mode={groupMode}
          data-appearance={appearance}
          data-all-round={groupAllRound}
          data-pressing={dragState.pressing ? "true" : undefined}
          style={thumbStyle}
        />
      )}
    </div>
  );
}

export const SegmentatorGroup = forwardRef<
  HTMLDivElement,
  SegmentatorGroupProps
>(
  (
    {
      className,
      value,
      defaultValue,
      onValueChange,
      mode = "nested",
      direction = "horizontal",
      appearance = "themed",
      allRound = false,
      equalWidth = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const [currentValue, setValue] = useSegmentatorState(
      value,
      defaultValue,
      onValueChange
    );
    const consumeClickRef = useRef(false);
    const ctx = useMemo<SegmentatorContextValue>(
      () => ({ mode, appearance, allRound, consumeClickRef }),
      [mode, appearance, allRound]
    );

    return (
      <SegmentedControl
        ref={ref}
        {...props}
        value={currentValue === "" ? null : currentValue}
        onValueChange={(next) => {
          if (next != null) setValue(next);
        }}
        disabled={disabled}
        orientation={direction}
        className={cn("aviala-segmentator-group", className)}
        data-mode={mode}
        data-direction={direction}
        data-appearance={appearance}
        data-all-round={allRound ? "true" : "false"}
        data-equal-width={equalWidth ? "true" : undefined}
        render={(elementProps) => (
          <SegmentatorContext.Provider value={ctx}>
            <SegmentatorGroupRoot
              {...elementProps}
              value={currentValue}
              disabled={disabled}
              direction={direction}
              setValue={setValue}
            />
          </SegmentatorContext.Provider>
        )}
      >
        {children}
      </SegmentedControl>
    );
  }
);
SegmentatorGroup.displayName = "SegmentatorGroup";

export type SegmentatorItemProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "value"
> & {
  value: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  iconOnly?: boolean;
};

export const SegmentatorItem = forwardRef<
  HTMLButtonElement,
  SegmentatorItemProps
>(
  (
    {
      className,
      value,
      leftIcon,
      rightIcon,
      iconOnly: iconOnlyProp,
      children,
      disabled,
      onClick,
      ...props
    },
    ref
  ) => {
    const ctx = useSegmentatorContext();
    const iconOnly = iconOnlyProp ?? (!!(leftIcon ?? rightIcon) && !children);
    const icon = iconOnly ? (leftIcon ?? rightIcon) : leftIcon;

    return (
      <SegmentedControlItem
        ref={ref}
        value={value}
        disabled={disabled}
        className={cn(
          "aviala-segmentator-item aviala-focus-ring",
          iconOnly && "min-w-0",
          className
        )}
        data-value={value}
        data-icon-only={iconOnly ? "true" : undefined}
        data-mode={ctx.mode}
        data-appearance={ctx.appearance}
        data-all-round={ctx.allRound ? "true" : "false"}
        onClick={(event) => {
          if (ctx.consumeClickRef.current) {
            ctx.consumeClickRef.current = false;
            event.preventDefault();
            return;
          }
          onClick?.(event);
        }}
        {...props}
        render={(elementProps, state) => {
          const { children: _children, ...domProps } = elementProps;
          return (
            <button
              {...domProps}
              type="button"
              disabled={state.disabled || undefined}
              data-selected={state.checked ? "true" : "false"}
            >
              <span className="aviala-segmentator-item__content">
                {renderIcon(icon)}
                {!iconOnly && (
                  <span
                    className={cn(
                      "relative z-[1] shrink-0 [word-break:break-word]",
                      typographyVariants({ level: "text" })
                    )}
                  >
                    {children}
                  </span>
                )}
                {!iconOnly && renderIcon(rightIcon)}
              </span>
            </button>
          );
        }}
      />
    );
  }
);
SegmentatorItem.displayName = "SegmentatorItem";