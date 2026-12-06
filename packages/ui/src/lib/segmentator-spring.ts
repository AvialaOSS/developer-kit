export type SegmentatorItemBox = {
  x: number;
  y: number;
  width: number;
  height: number;
  value?: string;
};

export type ContinuousThumbResult = {
  x: number;
  y: number;
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
  activeIndex: number;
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Maps a continuous pointer-driven thumb center coordinate onto the track:
 * - 1:1 tracking inside [firstCenter, lastCenter] with smooth size morphing
 * - Apple rubber-band resistance + subtle volume-preserving stretch at ends
 * - Instant activeIndex at segment midpoints for live preview + haptics
 */
export function interpolateContinuousThumb(
  items: readonly SegmentatorItemBox[],
  pointerCenterCoord: number,
  direction: "horizontal" | "vertical"
): ContinuousThumbResult | null {
  if (items.length === 0) return null;

  const vertical = direction === "vertical";
  const centers = items.map((item) =>
    vertical ? item.y + item.height / 2 : item.x + item.width / 2
  );

  const first = items[0];
  const lastIndex = items.length - 1;
  const last = items[lastIndex];

  if (pointerCenterCoord <= centers[0]) {
    const dim = vertical ? first.height : first.width;
    const resisted = rubberBand(pointerCenterCoord - centers[0], dim, 0.42);
    const center = centers[0] + resisted;
    const stretch =
      1 + Math.min(0.08, (Math.abs(resisted) / Math.max(dim, 1)) * 0.14);
    const squash = 1 / Math.sqrt(stretch);
    return {
      x: vertical ? first.x : center - first.width / 2,
      y: vertical ? center - first.height / 2 : first.y,
      width: first.width,
      height: first.height,
      scaleX: vertical ? squash : stretch,
      scaleY: vertical ? stretch : squash,
      activeIndex: 0,
    };
  }

  if (pointerCenterCoord >= centers[lastIndex]) {
    const dim = vertical ? last.height : last.width;
    const resisted = rubberBand(
      pointerCenterCoord - centers[lastIndex],
      dim,
      0.42
    );
    const center = centers[lastIndex] + resisted;
    const stretch =
      1 + Math.min(0.08, (Math.abs(resisted) / Math.max(dim, 1)) * 0.14);
    const squash = 1 / Math.sqrt(stretch);
    return {
      x: vertical ? last.x : center - last.width / 2,
      y: vertical ? center - last.height / 2 : last.y,
      width: last.width,
      height: last.height,
      scaleX: vertical ? squash : stretch,
      scaleY: vertical ? stretch : squash,
      activeIndex: lastIndex,
    };
  }

  let bracket = 0;
  for (let i = 0; i < lastIndex; i++) {
    if (
      pointerCenterCoord >= centers[i] &&
      pointerCenterCoord <= centers[i + 1]
    ) {
      bracket = i;
      break;
    }
  }

  const a = items[bracket];
  const b = items[bracket + 1];
  const span = Math.max(centers[bracket + 1] - centers[bracket], 1);
  const t = (pointerCenterCoord - centers[bracket]) / span;
  const width = lerp(a.width, b.width, t);
  const height = lerp(a.height, b.height, t);

  return {
    x: vertical ? lerp(a.x, b.x, t) : pointerCenterCoord - width / 2,
    y: vertical ? pointerCenterCoord - height / 2 : lerp(a.y, b.y, t),
    width,
    height,
    scaleX: 1,
    scaleY: 1,
    activeIndex: t < 0.5 ? bracket : bracket + 1,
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
