export type SegmentatorItemBox = {
  x: number;
  y: number;
  width: number;
  height: number;
  value?: string;
};

export type DetentDragOptions = {
  items: readonly SegmentatorItemBox[];
  pointerMainCoord: number;
  pointerCrossCoord: number;
  currentActiveIndex: number;
  direction: "horizontal" | "vertical";
  unclipped: boolean;
};

export type DetentDragResult = {
  x: number;
  y: number;
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
  contentOffsetX: number;
  contentOffsetY: number;
  activeIndex: number;
  crossed: boolean;
  crossDirection: -1 | 0 | 1;
};

/**
 * Apple UIScrollView / iOS UISegmentedControl asymptotic rubber-band curve.
 * Resists pulling past either end of the track without ever hitting a hard wall.
 */
export function rubberBand(
  overflow: number,
  dimension: number,
  coefficient = 0.55
): number {
  if (overflow === 0) return 0;
  const d = Math.max(dimension, 1);
  const abs = Math.abs(overflow);
  const sign = overflow < 0 ? -1 : 1;
  return sign * (1 - 1 / ((abs * coefficient) / d + 1)) * d;
}

/**
 * Sub-stepped semi-implicit Euler spring solver — unconditionally stable
 * across 60Hz, 120Hz ProMotion, and 240Hz displays.
 */
export function stepSpring(
  pos: number,
  vel: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): { pos: number; vel: number } {
  const clampedDt = Math.min(Math.max(dt, 0), 1 / 30);
  if (clampedDt === 0) return { pos, vel };

  const subSteps = Math.max(1, Math.ceil(clampedDt / 0.004));
  const h = clampedDt / subSteps;
  let nextPos = pos;
  let nextVel = vel;

  for (let i = 0; i < subSteps; i++) {
    const force = -stiffness * (nextPos - target);
    const drag = -damping * nextVel;
    nextVel += (force + drag) * h;
    nextPos += nextVel * h;
  }

  return { pos: nextPos, vel: nextVel };
}

function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return Math.max(0, Math.min(length - 1, index));
}

function getMainSpan(
  item: SegmentatorItemBox,
  direction: "horizontal" | "vertical"
): { start: number; size: number; end: number; center: number } {
  const start = direction === "vertical" ? item.y : item.x;
  const size = direction === "vertical" ? item.height : item.width;
  return {
    start,
    size,
    end: start + size,
    center: start + size / 2,
  };
}

/**
 * Resolves the active segment index with border hysteresis so hovering near
 * a seam between two segments never oscillates or chatters.
 */
export function resolveDetentIndex(
  items: readonly SegmentatorItemBox[],
  pointerMainCoord: number,
  currentActiveIndex: number,
  direction: "horizontal" | "vertical"
): number {
  if (items.length <= 1) return 0;
  let idx = clampIndex(currentActiveIndex, items.length);

  while (idx < items.length - 1) {
    const curr = getMainSpan(items[idx], direction);
    const next = getMainSpan(items[idx + 1], direction);
    const seam = (curr.end + next.start) / 2;
    const hysteresis = Math.min(10, next.size * 0.14);
    if (pointerMainCoord >= seam + hysteresis) {
      idx += 1;
    } else {
      break;
    }
  }

  while (idx > 0) {
    const prev = getMainSpan(items[idx - 1], direction);
    const curr = getMainSpan(items[idx], direction);
    const seam = (prev.end + curr.start) / 2;
    const hysteresis = Math.min(10, prev.size * 0.14);
    if (pointerMainCoord <= seam - hysteresis) {
      idx -= 1;
    } else {
      break;
    }
  }

  return idx;
}

/**
 * iOS magnetic-detent drag model:
 * - Anchors the thumb to the active segment with damped resistive tug inside it
 * - Pulls past outer track ends with asymptotic rubber-band resistance
 * - Lifts scale & allows subtle cross-axis follow when unclipped
 */
export function computeDetentDragThumb(
  options: DetentDragOptions
): DetentDragResult | null {
  const {
    items,
    pointerMainCoord,
    pointerCrossCoord,
    currentActiveIndex,
    direction,
    unclipped,
  } = options;
  if (items.length === 0) return null;

  const vertical = direction === "vertical";
  const clampedCurrent = clampIndex(currentActiveIndex, items.length);
  const nextIndex = resolveDetentIndex(
    items,
    pointerMainCoord,
    clampedCurrent,
    direction
  );
  const crossed = nextIndex !== clampedCurrent;
  const crossDirection: -1 | 0 | 1 =
    nextIndex > clampedCurrent ? 1 : nextIndex < clampedCurrent ? -1 : 0;

  const active = items[nextIndex];
  const mainDim = vertical ? active.height : active.width;
  const crossDim = vertical ? active.width : active.height;
  const activeMainCenter = (vertical ? active.y : active.x) + mainDim / 2;
  const activeCrossCenter = (vertical ? active.x : active.y) + crossDim / 2;

  const delta = pointerMainCoord - activeMainCenter;
  const half = Math.max(mainDim / 2, 1);
  const maxTug = Math.min(5, mainDim * 0.14);
  const edgeBaseTug = Math.tanh(0.85) * maxTug;

  let mainOffset = 0;
  let tugStretch = 0;
  let edgeStretch = 0;

  const atLeadingEdge = nextIndex === 0 && delta < -half;
  const atTrailingEdge = nextIndex === items.length - 1 && delta > half;

  if (atLeadingEdge || atTrailingEdge) {
    const extra = delta < 0 ? delta + half : delta - half;
    const baseTug = delta < 0 ? -edgeBaseTug : edgeBaseTug;
    const maxEdgeOvershoot = unclipped
      ? Math.min(12, mainDim * 0.22)
      : Math.min(5, mainDim * 0.1);
    mainOffset =
      baseTug + rubberBand(extra, maxEdgeOvershoot, unclipped ? 0.35 : 0.22);
    edgeStretch = Math.min(
      0.06,
      (Math.abs(extra) / Math.max(mainDim, 1)) * 0.05
    );
  } else {
    const normalized = Math.max(-1.5, Math.min(1.5, delta / half));
    mainOffset = Math.tanh(normalized * 0.85) * maxTug;
    tugStretch = Math.min(
      0.03,
      (Math.abs(mainOffset) / Math.max(mainDim, 1)) * 0.18
    );
  }

  const crossOffset = unclipped
    ? Math.max(
        -4,
        Math.min(
          4,
          rubberBand(
            pointerCrossCoord - activeCrossCenter,
            Math.max(crossDim, 28),
            0.16
          )
        )
      )
    : 0;

  const baseMainScale = unclipped ? 1.05 : 0.99;
  const baseCrossScale = unclipped ? 1.12 : 0.96;
  const totalStretch = edgeStretch + tugStretch;
  const mainScale = baseMainScale + totalStretch;
  const crossScale = baseCrossScale / Math.sqrt(1 + totalStretch);

  const contentMain = Math.max(-10, Math.min(10, mainOffset * 0.6));
  const contentCross = Math.max(-3, Math.min(3, crossOffset * 0.6));

  return {
    x: vertical ? active.x + crossOffset : active.x + mainOffset,
    y: vertical ? active.y + mainOffset : active.y + crossOffset,
    width: active.width,
    height: active.height,
    scaleX: vertical ? crossScale : mainScale,
    scaleY: vertical ? mainScale : crossScale,
    contentOffsetX: vertical ? contentCross : contentMain,
    contentOffsetY: vertical ? contentMain : contentCross,
    activeIndex: nextIndex,
    crossed,
    crossDirection,
  };
}

export function projectFlickCoord(
  coord: number,
  velocityPxPerSec: number,
  horizonSec = 0.11
): number {
  return coord + velocityPxPerSec * horizonSec;
}

export function pickReleaseItemIndex(
  items: readonly SegmentatorItemBox[],
  currentThumbCenter: number,
  velocityPxPerSec: number,
  direction: "horizontal" | "vertical"
): number {
  if (items.length <= 1) return 0;
  const vertical = direction === "vertical";
  const projected = projectFlickCoord(currentThumbCenter, velocityPxPerSec);

  let bestIndex = 0;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < items.length; i++) {
    const center = vertical
      ? items[i].y + items[i].height / 2
      : items[i].x + items[i].width / 2;
    const dist = Math.abs(projected - center);
    if (dist < bestDist) {
      bestDist = dist;
      bestIndex = i;
    }
  }
  return bestIndex;
}

/**
 * Picks the release detent: slow releases commit the exact highlighted detent;
 * brisk flicks (>= 260 px/s) project ahead or step at least one segment.
 */
export function pickReleaseDetentIndex(
  items: readonly SegmentatorItemBox[],
  activeIndex: number,
  velocityPxPerSec: number,
  direction: "horizontal" | "vertical"
): number {
  if (items.length <= 1) return 0;
  const clamped = clampIndex(activeIndex, items.length);
  if (Math.abs(velocityPxPerSec) < 260) {
    return clamped;
  }

  const vertical = direction === "vertical";
  const active = items[clamped];
  const activeCenter = vertical
    ? active.y + active.height / 2
    : active.x + active.width / 2;

  const projectedIdx = pickReleaseItemIndex(
    items,
    activeCenter,
    velocityPxPerSec,
    direction
  );
  if (projectedIdx !== clamped) {
    return projectedIdx;
  }

  const step = velocityPxPerSec > 0 ? 1 : -1;
  return clampIndex(clamped + step, items.length);
}
