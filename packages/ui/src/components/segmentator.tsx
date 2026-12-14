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
import {
  computeDetentDragThumb,
  pickReleaseDetentIndex,
  stepSpring,
  type SegmentatorItemBox,
} from "../lib/segmentator-spring";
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

const SEGMENTATOR_DRAG_THRESHOLD_PX = 3;
const SEGMENTATOR_HAPTIC_PRESS_PATTERN = [20, 30, 15] as const;
const SEGMENTATOR_HAPTIC_SELECT_MS = 16;

export function getPressedItemFromTarget(
  target: EventTarget | null
): HTMLButtonElement | null {
  // `instanceof Element` fails across documents (iframe preview, portal), so
  // duck-type instead of comparing against this realm's constructor.
  const element = target as Element | null;
  if (!element || typeof element.closest !== "function") return null;
  const item = element.closest<HTMLButtonElement>(".aviala-segmentator-item");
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
  lastClientX: number;
  lastClientY: number;
  lastSampleTime: number;
  velocityPxPerSec: number;
  moved: boolean;
  items: HTMLButtonElement[];
  itemBoxes: SegmentatorItemBox[];
  activeIndex: number;
  previewValue: string | null;
  cleanupWindowListeners?: () => void;
};

/** Geometry (x/y/width/height) is always written imperatively — React must not own those. */
function buildThumbStyle(): CSSProperties {
  return {
    position: "absolute",
    top: 0,
    left: 0,
    pointerEvents: "none",
    zIndex: 1,
    transformOrigin: "center center",
  };
}

/**
 * The window that owns `node`. Pointer events and media state never cross
 * document boundaries, so a group rendered into another document (iframe
 * preview, portal) must listen on its own view instead of the module global.
 */
export function segmentatorOwnerView(
  node: Node | null | undefined
): Window | null {
  return node?.ownerDocument?.defaultView ?? null;
}

export function isSegmentatorDragPointer(
  pointerType: string,
  view?: Window | null
): boolean {
  if (
    pointerType === "touch" ||
    pointerType === "pen" ||
    pointerType === "mouse"
  ) {
    return true;
  }
  const target = view ?? (typeof window !== "undefined" ? window : null);
  if (!target) return false;
  return target.matchMedia("(hover: none), (pointer: coarse)").matches;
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
    x:
      (scaleX === 0 ? 0 : (elRect.left - groupRect.left) / scaleX) +
      ancestor.scrollLeft,
    y:
      (scaleY === 0 ? 0 : (elRect.top - groupRect.top) / scaleY) +
      ancestor.scrollTop,
  };
}

function measureItemThumbMetrics(
  item: HTMLButtonElement,
  group: HTMLElement
): SegmentatorThumbMetrics {
  const { x, y } = offsetRelativeTo(item, group);
  return {
    x,
    y,
    width: item.offsetWidth,
    height: item.offsetHeight,
  };
}

function prefersSegmentatorReducedMotion(view?: Window | null): boolean {
  const target = view ?? (typeof window !== "undefined" ? window : null);
  return Boolean(
    target?.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function syncSegmentatorOverflowing(group: HTMLElement) {
  const vertical = group.getAttribute("data-direction") === "vertical";
  const viewportSpan = vertical ? group.clientHeight : group.clientWidth;
  if (viewportSpan <= 0) {
    group.removeAttribute("data-overflowing");
    return false;
  }

  const items = Array.from(
    group.querySelectorAll<HTMLElement>(".aviala-segmentator-item")
  );
  if (items.length === 0) {
    group.removeAttribute("data-overflowing");
    return false;
  }

  const cs = getComputedStyle(group);
  const gap = parseFloat(vertical ? cs.rowGap : cs.columnGap) || 0;
  const pad = vertical
    ? (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)
    : (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);

  let contentSpan = pad + Math.max(0, items.length - 1) * gap;
  for (const item of items) {
    contentSpan += vertical ? item.offsetHeight : item.offsetWidth;
  }

  const overflowing = contentSpan > viewportSpan + 1;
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

function applyThumbMetrics(
  el: HTMLSpanElement,
  metrics: SegmentatorThumbMetrics,
  instant = false,
  scaleX = 1,
  scaleY = 1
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
  el.style.setProperty("--segmentator-thumb-scale", String(scaleX));
  el.style.setProperty("--segmentator-thumb-scale-y", String(scaleY));
  if (instant) {
    void el.offsetWidth;
    el.removeAttribute("data-instant");
  }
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

type SpringAxis = { pos: number; vel: number; target: number };

type SpringEngineState = {
  x: SpringAxis;
  y: SpringAxis;
  width: SpringAxis;
  height: SpringAxis;
  scaleX: SpringAxis;
  scaleY: SpringAxis;
  contentX: SpringAxis;
  contentY: SpringAxis;
  contentItemEl: HTMLButtonElement | null;
  stiffness: number;
  damping: number;
  rafId: number | null;
  lastTime: number;
  unclippedSettleReadyAt: number;
  initialized: boolean;
};

function createAxis(v = 0): SpringAxis {
  return { pos: v, vel: 0, target: v };
}

function releaseContentItem(el: HTMLButtonElement | null) {
  if (!el) return;
  el.removeAttribute("data-content-spring");
  el.style.removeProperty("--segmentator-content-x");
  el.style.removeProperty("--segmentator-content-y");
}

function isAxisSettled(axis: SpringAxis, eps = 0.05): boolean {
  return Math.abs(axis.pos - axis.target) < eps && Math.abs(axis.vel) < 0.5;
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
  const onFrameRef = useRef<(() => void) | null>(null);

  const springRef = useRef<SpringEngineState>({
    x: createAxis(0),
    y: createAxis(0),
    width: createAxis(0),
    height: createAxis(0),
    scaleX: createAxis(1),
    scaleY: createAxis(1),
    contentX: createAxis(0),
    contentY: createAxis(0),
    contentItemEl: null,
    stiffness: 420,
    damping: 32,
    rafId: null,
    lastTime: 0,
    unclippedSettleReadyAt: 0,
    initialized: false,
  });

  dragStateRef.current = dragState;

  const stopSpringLoop = useCallback(() => {
    const s = springRef.current;
    if (s.rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(s.rafId);
      s.rafId = null;
    }
    s.unclippedSettleReadyAt = 0;
    s.contentX = createAxis(0);
    s.contentY = createAxis(0);
    releaseContentItem(s.contentItemEl);
    s.contentItemEl = null;
    const el = thumbElRef.current;
    if (el) el.removeAttribute("data-spring");
    groupRef.current?.removeAttribute("data-moving");
    groupRef.current?.removeAttribute("data-unclipped");
  }, [groupRef]);

  const ensureSpringRunning = useCallback(() => {
    const s = springRef.current;
    if (typeof requestAnimationFrame !== "function") return;
    const el = thumbElRef.current;
    if (el) el.setAttribute("data-spring", "true");
    if (s.rafId !== null) return;

    s.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - s.lastTime) / 1000, 1 / 30);
      s.lastTime = now;

      onFrameRef.current?.();

      const { stiffness, damping } = s;
      const scaleStiffness = 480;
      const scaleDamping = 24;

      const nx = stepSpring(
        s.x.pos,
        s.x.vel,
        s.x.target,
        stiffness,
        damping,
        dt
      );
      const ny = stepSpring(
        s.y.pos,
        s.y.vel,
        s.y.target,
        stiffness,
        damping,
        dt
      );
      const nw = stepSpring(
        s.width.pos,
        s.width.vel,
        s.width.target,
        stiffness,
        damping,
        dt
      );
      const nh = stepSpring(
        s.height.pos,
        s.height.vel,
        s.height.target,
        stiffness,
        damping,
        dt
      );
      const nsx = stepSpring(
        s.scaleX.pos,
        s.scaleX.vel,
        s.scaleX.target,
        scaleStiffness,
        scaleDamping,
        dt
      );
      const nsy = stepSpring(
        s.scaleY.pos,
        s.scaleY.vel,
        s.scaleY.target,
        scaleStiffness,
        scaleDamping,
        dt
      );
      const ncx = stepSpring(
        s.contentX.pos,
        s.contentX.vel,
        s.contentX.target,
        stiffness,
        damping,
        dt
      );
      const ncy = stepSpring(
        s.contentY.pos,
        s.contentY.vel,
        s.contentY.target,
        stiffness,
        damping,
        dt
      );

      s.x.pos = nx.pos;
      s.x.vel = nx.vel;
      s.y.pos = ny.pos;
      s.y.vel = ny.vel;
      s.width.pos = nw.pos;
      s.width.vel = nw.vel;
      s.height.pos = nh.pos;
      s.height.vel = nh.vel;
      s.scaleX.pos = nsx.pos;
      s.scaleX.vel = nsx.vel;
      s.scaleY.pos = nsy.pos;
      s.scaleY.vel = nsy.vel;
      s.contentX.pos = ncx.pos;
      s.contentX.vel = ncx.vel;
      s.contentY.pos = ncy.pos;
      s.contentY.vel = ncy.vel;

      if (s.contentItemEl) {
        s.contentItemEl.style.setProperty(
          "--segmentator-content-x",
          `${s.contentX.pos}px`
        );
        s.contentItemEl.style.setProperty(
          "--segmentator-content-y",
          `${s.contentY.pos}px`
        );
      }

      const targetEl = thumbElRef.current;
      const currentMetrics: SegmentatorThumbMetrics = {
        x: s.x.pos,
        y: s.y.pos,
        width: Math.max(0, s.width.pos),
        height: Math.max(0, s.height.pos),
      };
      metricsRef.current = currentMetrics;

      if (targetEl) {
        targetEl.style.width = `${currentMetrics.width}px`;
        targetEl.style.height = `${currentMetrics.height}px`;
        targetEl.style.setProperty(
          "--segmentator-thumb-x",
          `${currentMetrics.x}px`
        );
        targetEl.style.setProperty(
          "--segmentator-thumb-y",
          `${currentMetrics.y}px`
        );
        targetEl.style.setProperty(
          "--segmentator-thumb-scale",
          String(s.scaleX.pos)
        );
        targetEl.style.setProperty(
          "--segmentator-thumb-scale-y",
          String(s.scaleY.pos)
        );
      }

      const geometrySettled =
        !dragStateRef.current.pressing &&
        !dragStateRef.current.active &&
        isAxisSettled(s.x) &&
        isAxisSettled(s.y) &&
        isAxisSettled(s.width) &&
        isAxisSettled(s.height) &&
        isAxisSettled(s.scaleX, 0.002) &&
        isAxisSettled(s.scaleY, 0.002) &&
        isAxisSettled(s.contentX) &&
        isAxisSettled(s.contentY);

      if (
        geometrySettled &&
        groupRef.current?.getAttribute("data-moving") === "true"
      ) {
        groupRef.current.removeAttribute("data-moving");
        if (
          groupRef.current.getAttribute("data-mode") === "nested" &&
          groupRef.current.getAttribute("data-unclipped") === "true"
        ) {
          groupRef.current.setAttribute("data-unclipped", "settling");
          s.unclippedSettleReadyAt = now + 200;
          s.rafId = requestAnimationFrame(tick);
          return;
        }
      }

      const settled = geometrySettled && now >= s.unclippedSettleReadyAt;

      if (settled) {
        s.x.pos = s.x.target;
        s.x.vel = 0;
        s.y.pos = s.y.target;
        s.y.vel = 0;
        s.width.pos = s.width.target;
        s.width.vel = 0;
        s.height.pos = s.height.target;
        s.height.vel = 0;
        s.scaleX.pos = s.scaleX.target;
        s.scaleX.vel = 0;
        s.scaleY.pos = s.scaleY.target;
        s.scaleY.vel = 0;
        s.rafId = null;
        if (targetEl) {
          applyThumbMetrics(
            targetEl,
            {
              x: s.x.target,
              y: s.y.target,
              width: s.width.target,
              height: s.height.target,
            },
            true,
            s.scaleX.target,
            s.scaleY.target
          );
          targetEl.removeAttribute("data-spring");
        }
        s.unclippedSettleReadyAt = 0;
        s.contentX = createAxis(0);
        s.contentY = createAxis(0);
        releaseContentItem(s.contentItemEl);
        s.contentItemEl = null;
        groupRef.current?.removeAttribute("data-moving");
        groupRef.current?.removeAttribute("data-unclipped");
        return;
      }

      s.rafId = requestAnimationFrame(tick);
    };

    s.rafId = requestAnimationFrame(tick);
  }, []);

  const setSpringTargets = useCallback(
    (
      targets: {
        x?: number;
        y?: number;
        width?: number;
        height?: number;
        scaleX?: number;
        scaleY?: number;
      },
      options?: {
        stiffness?: number;
        damping?: number;
        velX?: number;
        velY?: number;
      }
    ) => {
      const s = springRef.current;
      if (targets.x !== undefined) s.x.target = targets.x;
      if (targets.y !== undefined) s.y.target = targets.y;
      if (targets.width !== undefined) s.width.target = targets.width;
      if (targets.height !== undefined) s.height.target = targets.height;
      if (targets.scaleX !== undefined) s.scaleX.target = targets.scaleX;
      if (targets.scaleY !== undefined) s.scaleY.target = targets.scaleY;
      if (options?.stiffness !== undefined) s.stiffness = options.stiffness;
      if (options?.damping !== undefined) s.damping = options.damping;
      if (options?.velX !== undefined) s.x.vel = options.velX;
      if (options?.velY !== undefined) s.y.vel = options.velY;
      ensureSpringRunning();
    },
    [ensureSpringRunning]
  );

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
      const s = springRef.current;
      const el = thumbElRef.current;
      if (instant || !s.initialized || !el) {
        stopSpringLoop();
        s.x = createAxis(metrics.x);
        s.y = createAxis(metrics.y);
        s.width = createAxis(metrics.width);
        s.height = createAxis(metrics.height);
        s.scaleX = createAxis(1);
        s.scaleY = createAxis(1);
        s.initialized = true;
        metricsRef.current = metrics;
        setThumb(metrics);
        if (el) applyThumbMetrics(el, metrics, true, 1, 1);
        return;
      }

      const prev = metricsRef.current;
      if (
        prev &&
        !prefersSegmentatorReducedMotion(
          segmentatorOwnerView(groupRef.current)
        )
      ) {
        const dx = Math.abs(metrics.x - prev.x);
        const dy = Math.abs(metrics.y - prev.y);
        if (Math.hypot(dx, dy) > 1) {
          s.unclippedSettleReadyAt = 0;
          groupRef.current?.setAttribute("data-moving", "true");
          if (groupRef.current && !isSegmentatorOverflowing(groupRef.current)) {
            groupRef.current.setAttribute("data-unclipped", "true");
          }
        }
        if (Math.hypot(dx, dy) > 10) {
          if (dx >= dy) {
            s.scaleX.vel += 0.7;
            s.scaleY.vel -= 0.45;
          } else {
            s.scaleY.vel += 0.7;
            s.scaleX.vel -= 0.45;
          }
        }
      }

      setThumb(metrics);
      setSpringTargets(
        {
          x: metrics.x,
          y: metrics.y,
          width: metrics.width,
          height: metrics.height,
          scaleX: 1,
          scaleY: 1,
        },
        { stiffness: 480, damping: 30 }
      );
    },
    [setSpringTargets, stopSpringLoop]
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
      const m = metricsRef.current;
      const s = springRef.current;
      s.x = createAxis(m.x);
      s.y = createAxis(m.y);
      s.width = createAxis(m.width);
      s.height = createAxis(m.height);
      s.scaleX = createAxis(1);
      s.scaleY = createAxis(1);
      s.initialized = true;
      applyThumbMetrics(node, m, true, 1, 1);
      isInitialMount.current = false;
    }
  }, []);

  useEffect(() => () => stopSpringLoop(), [stopSpringLoop]);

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
    const prefersReducedMotion = prefersSegmentatorReducedMotion(
      segmentatorOwnerView(el)
    );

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
      if (dragStateRef.current.pressing || dragStateRef.current.active) return;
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
    layoutObserver.observe(
      group.ownerDocument?.documentElement ?? document.documentElement,
      {
        attributes: true,
        attributeFilter: ["data-density", "data-mode"],
      }
    );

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

  return {
    thumb,
    onThumbRef,
    springRef,
    onFrameRef,
    setSpringTargets,
    syncThumb,
  };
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
  const {
    thumb,
    onThumbRef,
    springRef,
    onFrameRef,
    setSpringTargets,
    syncThumb,
  } = useSegmentatorThumb(groupRef, value, layoutKey, dragState);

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
    onFrameRef.current = null;
    setDragState({ pressing: false, active: false });
    const group = groupRef.current;
    if (group) {
      applyDragPreview(group, null);
      if (!springRef.current.rafId) {
        springRef.current.unclippedSettleReadyAt = 0;
        springRef.current.contentX = createAxis(0);
        springRef.current.contentY = createAxis(0);
        releaseContentItem(springRef.current.contentItemEl);
        springRef.current.contentItemEl = null;
        group.removeAttribute("data-moving");
        group.removeAttribute("data-unclipped");
      }
    }
    const thumbEl = group?.querySelector<HTMLSpanElement>(
      ".aviala-segmentator-thumb"
    );
    if (thumbEl) {
      thumbEl.removeAttribute("data-pressing");
      thumbEl.removeAttribute("data-instant");
    }
  }, [onFrameRef]);

  const updateDragThumb = useCallback(
    (clientX: number, clientY: number) => {
      const group = groupRef.current;
      const drag = pointerDragRef.current;
      if (!group || !drag || drag.itemBoxes.length === 0) return;

      const now = performance.now();
      const dt = Math.max((now - drag.lastSampleTime) / 1000, 0.001);
      const vertical = direction === "vertical";
      const deltaCoord = vertical
        ? clientY - drag.lastClientY
        : clientX - drag.lastClientX;
      const instantVel = deltaCoord / dt;
      drag.velocityPxPerSec = drag.velocityPxPerSec * 0.65 + instantVel * 0.35;
      drag.lastClientX = clientX;
      drag.lastClientY = clientY;
      drag.lastSampleTime = now;

      const rect = group.getBoundingClientRect();
      const pointerMainCoord = vertical
        ? clientY - rect.top + group.scrollTop
        : clientX - rect.left + group.scrollLeft;
      const pointerCrossCoord = vertical
        ? clientX - rect.left + group.scrollLeft
        : clientY - rect.top + group.scrollTop;

      const result = computeDetentDragThumb({
        items: drag.itemBoxes,
        pointerMainCoord,
        pointerCrossCoord,
        currentActiveIndex: drag.activeIndex,
        direction,
        unclipped: !isSegmentatorOverflowing(group),
      });
      if (!result) return;

      const reducedMotion = prefersSegmentatorReducedMotion(
        segmentatorOwnerView(group)
      );

      if (result.crossed) {
        drag.activeIndex = result.activeIndex;
        const item = drag.items[result.activeIndex];
        drag.previewValue = item?.dataset.value ?? drag.previewValue;
        triggerSegmentatorHaptic("select");
        if (item) applyDragPreview(group, item);

        if (!reducedMotion) {
          const s = springRef.current;
          if (vertical) {
            s.scaleY.vel += 1.9;
            s.scaleX.vel -= 1.1;
            s.y.vel += result.crossDirection * 180;
          } else {
            s.scaleX.vel += 1.9;
            s.scaleY.vel -= 1.1;
            s.x.vel += result.crossDirection * 180;
          }
        }
      }

      const s = springRef.current;
      const activeItem = drag.items[result.activeIndex] ?? null;
      if (!reducedMotion) {
        if (activeItem !== s.contentItemEl) {
          releaseContentItem(s.contentItemEl);
          s.contentItemEl = activeItem;
          s.contentX = createAxis(0);
          s.contentY = createAxis(0);
          if (activeItem) {
            activeItem.setAttribute("data-content-spring", "true");
            if (result.crossed) {
              if (vertical) {
                s.contentY.vel = result.crossDirection * 85;
              } else {
                s.contentX.vel = result.crossDirection * 85;
              }
            }
          }
        }
        s.contentX.target = result.contentOffsetX;
        s.contentY.target = result.contentOffsetY;
      } else {
        releaseContentItem(s.contentItemEl);
        s.contentItemEl = null;
      }

      if (reducedMotion) {
        syncThumb(
          {
            x: result.x,
            y: result.y,
            width: result.width,
            height: result.height,
          },
          true
        );
        return;
      }

      setSpringTargets(
        {
          x: result.x,
          y: result.y,
          width: result.width,
          height: result.height,
          scaleX: result.scaleX,
          scaleY: result.scaleY,
        },
        { stiffness: 520, damping: 28 }
      );
    },
    [direction, setSpringTargets, springRef, syncThumb]
  );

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

      const vertical = direction === "vertical";
      const reducedMotion = prefersSegmentatorReducedMotion(
        segmentatorOwnerView(group)
      );
      springRef.current.contentX.target = 0;
      springRef.current.contentY.target = 0;

      if (drag.moved && drag.itemBoxes.length > 0) {
        consumeClickRef.current = true;
        const releaseIdx = pickReleaseDetentIndex(
          drag.itemBoxes,
          drag.activeIndex,
          drag.velocityPxPerSec,
          direction
        );
        const targetBox = drag.itemBoxes[releaseIdx];
        const targetValue =
          drag.items[releaseIdx]?.dataset.value ?? drag.previewValue ?? value;
        if (reducedMotion) {
          springRef.current.unclippedSettleReadyAt = 0;
          releaseContentItem(springRef.current.contentItemEl);
          springRef.current.contentItemEl = null;
          group.removeAttribute("data-unclipped");
          syncThumb(targetBox, true);
        } else {
          if (group.getAttribute("data-unclipped") === "true") {
            group.setAttribute("data-unclipped", "settling");
            springRef.current.unclippedSettleReadyAt = performance.now() + 220;
          }
          const releaseVel = Math.max(
            -900,
            Math.min(900, drag.velocityPxPerSec * 0.35)
          );
          setSpringTargets(
            {
              x: targetBox.x,
              y: targetBox.y,
              width: targetBox.width,
              height: targetBox.height,
              scaleX: 1,
              scaleY: 1,
            },
            {
              stiffness: 460,
              damping: 28,
              ...(vertical ? { velY: releaseVel } : { velX: releaseVel }),
            }
          );
        }
        if (targetValue) setValue(targetValue);
      } else {
        if (!reducedMotion && group.getAttribute("data-moving") === "true") {
          setSpringTargets(
            { scaleX: 1, scaleY: 1 },
            { stiffness: 460, damping: 28 }
          );
        } else {
          springRef.current.unclippedSettleReadyAt = 0;
          releaseContentItem(springRef.current.contentItemEl);
          springRef.current.contentItemEl = null;
          group.removeAttribute("data-moving");
          group.removeAttribute("data-unclipped");
          if (reducedMotion) {
            const targetBox = drag.itemBoxes[drag.activeIndex];
            if (targetBox) syncThumb(targetBox, true);
          } else {
            setSpringTargets(
              { scaleX: 1, scaleY: 1 },
              { stiffness: 460, damping: 28 }
            );
          }
        }
        if (drag.previewValue && drag.previewValue !== value) {
          consumeClickRef.current = true;
          setValue(drag.previewValue);
        }
      }

      resetPointerInteraction();
    },
    [
      consumeClickRef,
      direction,
      resetPointerInteraction,
      setSpringTargets,
      setValue,
      syncThumb,
      value,
    ]
  );

  const attachWindowDragListeners = useCallback(
    (pointerId: number) => {
      // The group can live in another document (iframe preview, portal); pointer
      // events never cross document boundaries, so listen on the group's view.
      const view = segmentatorOwnerView(groupRef.current) ?? window;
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
          springRef.current.unclippedSettleReadyAt = 0;
          groupRef.current?.removeAttribute("data-moving");
          if (groupRef.current && !isSegmentatorOverflowing(groupRef.current)) {
            groupRef.current.setAttribute("data-unclipped", "true");
          }
          setDragState({ pressing: true, active: true });
        }
        event.preventDefault();
        updateDragThumb(event.clientX, event.clientY);
      };

      const onPointerEnd = (event: PointerEvent) => {
        if (event.pointerId !== pointerId) return;
        finishPointerInteraction(event.pointerId);
      };

      view.addEventListener("pointermove", onPointerMove, {
        capture: true,
        passive: false,
      });
      view.addEventListener("pointerup", onPointerEnd, { capture: true });
      view.addEventListener("pointercancel", onPointerEnd, {
        capture: true,
      });

      return () => {
        view.removeEventListener("pointermove", onPointerMove, {
          capture: true,
        });
        view.removeEventListener("pointerup", onPointerEnd, {
          capture: true,
        });
        view.removeEventListener("pointercancel", onPointerEnd, {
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
    if (
      disabled ||
      !isSegmentatorDragPointer(
        event.pointerType,
        segmentatorOwnerView(event.currentTarget)
      )
    )
      return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const pressedItem = getPressedItemFromTarget(event.target);
    if (!pressedItem) return;

    const group = groupRef.current;
    if (!group) return;

    // On touch when overflowing, panning from an unselected item scrolls the strip.
    if (
      event.pointerType === "touch" &&
      isSegmentatorOverflowing(group) &&
      pressedItem.getAttribute("data-selected") !== "true"
    ) {
      return;
    }

    const items = getEnabledSegmentatorItems(group);
    if (items.length === 0) return;
    const itemBoxes = items.map((item) => measureItemThumbMetrics(item, group));
    const pressedIndex = Math.max(0, items.indexOf(pressedItem));
    const pressedBox = itemBoxes[pressedIndex];
    const pressedValue = pressedItem.dataset.value ?? value ?? null;

    const vertical = direction === "vertical";
    const isSelected = pressedItem.getAttribute("data-selected") === "true";
    const reducedMotion = prefersSegmentatorReducedMotion(
      segmentatorOwnerView(group)
    );

    triggerSegmentatorHaptic("press");
    event.preventDefault();

    const drag: SegmentatorPointerDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastClientX: event.clientX,
      lastClientY: event.clientY,
      lastSampleTime: performance.now(),
      velocityPxPerSec: 0,
      moved: false,
      items,
      itemBoxes,
      activeIndex: pressedIndex,
      previewValue: pressedValue,
    };
    pointerDragRef.current = drag;
    drag.cleanupWindowListeners = attachWindowDragListeners(event.pointerId);

    onFrameRef.current = () => {
      const currentDrag = pointerDragRef.current;
      if (
        !currentDrag ||
        !currentDrag.moved ||
        !isSegmentatorOverflowing(group)
      ) {
        return;
      }
      const gRect = group.getBoundingClientRect();
      const edgeZone = 32;
      if (vertical) {
        if (currentDrag.lastClientY < gRect.top + edgeZone) {
          group.scrollTop -= 6;
          updateDragThumb(currentDrag.lastClientX, currentDrag.lastClientY);
        } else if (currentDrag.lastClientY > gRect.bottom - edgeZone) {
          group.scrollTop += 6;
          updateDragThumb(currentDrag.lastClientX, currentDrag.lastClientY);
        }
      } else {
        if (currentDrag.lastClientX < gRect.left + edgeZone) {
          group.scrollLeft -= 6;
          updateDragThumb(currentDrag.lastClientX, currentDrag.lastClientY);
        } else if (currentDrag.lastClientX > gRect.right - edgeZone) {
          group.scrollLeft += 6;
          updateDragThumb(currentDrag.lastClientX, currentDrag.lastClientY);
        }
      }
    };

    if (!springRef.current.initialized || reducedMotion) {
      syncThumb(pressedBox, true);
    } else {
      const s = springRef.current;
      if (!isSelected) {
        s.unclippedSettleReadyAt = 0;
        group.setAttribute("data-moving", "true");
        if (!isSegmentatorOverflowing(group)) {
          group.setAttribute("data-unclipped", "true");
        }
        const dx = Math.abs(pressedBox.x - s.x.pos);
        const dy = Math.abs(pressedBox.y - s.y.pos);
        if (Math.hypot(dx, dy) > 10) {
          if (dx >= dy) {
            s.scaleX.vel += 0.7;
            s.scaleY.vel -= 0.45;
          } else {
            s.scaleY.vel += 0.7;
            s.scaleX.vel -= 0.45;
          }
        }
      }
      setSpringTargets(
        {
          x: pressedBox.x,
          y: pressedBox.y,
          width: pressedBox.width,
          height: pressedBox.height,
          scaleX: 0.97,
          scaleY: 0.95,
        },
        { stiffness: 520, damping: 32 }
      );
    }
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
    const nextItem = event.key === "Home" ? items[0] : items[items.length - 1];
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
