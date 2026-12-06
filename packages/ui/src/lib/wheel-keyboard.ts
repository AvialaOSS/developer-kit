import {
  normalizeWheelIndex,
  stepLoopRawIndex,
} from "./sticky-wheel";

const DEFAULT_PAGE_SIZE = 5;
const DEFAULT_TYPEAHEAD_TIMEOUT_MS = 600;

export function resolveWheelPageTarget(
  key: "PageUp" | "PageDown",
  currentRaw: number,
  count: number,
  loop: boolean,
  sections: number,
  middleSection: number,
  pageSize = DEFAULT_PAGE_SIZE
): number {
  if (count <= 0) return 0;
  const delta = key === "PageUp" ? -Math.min(pageSize, count) : Math.min(pageSize, count);
  if (loop && count > 1) {
    return stepLoopRawIndex(currentRaw, delta, count, sections, middleSection)
      .rawIndex;
  }
  return Math.max(0, Math.min(count - 1, currentRaw + delta));
}

export type WheelTypeahead = {
  push: (
    key: string,
    labels: readonly string[],
    currentIndex: number
  ) => number | null;
  reset: () => void;
};

export function createWheelTypeahead(
  timeoutMs = DEFAULT_TYPEAHEAD_TIMEOUT_MS
): WheelTypeahead {
  let buffer = "";
  let timer: ReturnType<typeof setTimeout> | null = null;

  const reset = () => {
    buffer = "";
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const push = (
    key: string,
    labels: readonly string[],
    currentIndex: number
  ): number | null => {
    if (labels.length === 0 || key.length !== 1 || key === " ") return null;

    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(reset, timeoutMs);

    const char = key.toLowerCase();
    const prevBuffer = buffer;
    buffer += char;

    const normalized = labels.map((l) => l.trim().toLowerCase());
    const count = normalized.length;
    const safeCurrent = normalizeWheelIndex(
      currentIndex >= 0 ? currentIndex : 0,
      count
    );

    const isRepeatedSingleChar =
      prevBuffer.length >= 1 &&
      buffer.split("").every((c) => c === char) &&
      prevBuffer === buffer.slice(0, -1);

    if (isRepeatedSingleChar) {
      for (let offset = 1; offset <= count; offset++) {
        const idx = (safeCurrent + offset) % count;
        if (normalized[idx].startsWith(char)) return idx;
      }
    }

    const query = buffer;
    for (let offset = 0; offset < count; offset++) {
      const idx = (safeCurrent + offset) % count;
      if (normalized[idx].startsWith(query)) return idx;
    }
    for (let offset = 0; offset < count; offset++) {
      const idx = (safeCurrent + offset) % count;
      if (normalized[idx].includes(query)) return idx;
    }

    // Fallback: try just the newly typed character
    if (query.length > 1) {
      buffer = char;
      for (let offset = 1; offset <= count; offset++) {
        const idx = (safeCurrent + offset) % count;
        if (normalized[idx].startsWith(char)) return idx;
      }
    }

    return null;
  };

  return { push, reset };
}
