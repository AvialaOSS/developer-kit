const KBD_ATTR = "data-aviala-kbd";
const OVERLAY_ATTR = "data-aviala-focus-overlay";
const OVERLAY_CLASS = "aviala-focus-overlay";
const CLEANUP_KEY = "__avialaKeyboardFocusCleanup__";
const MAX_GLIDE_DISTANCE_PX = 900;

const TEXT_INPUT_TYPES = new Set([
  "",
  "text",
  "search",
  "url",
  "tel",
  "email",
  "password",
  "number",
  "date",
  "time",
  "datetime-local",
  "month",
  "week",
]);

const NAV_KEYS = new Set([
  "Tab",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "Escape",
]);

let installed = false;

export function isTextEditableElement(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false;
  const el = target as Partial<HTMLElement & HTMLInputElement>;
  const tag = typeof el.tagName === "string" ? el.tagName.toUpperCase() : "";
  if (tag === "TEXTAREA") return true;
  if (tag === "INPUT") {
    const type = typeof el.type === "string" ? el.type.toLowerCase() : "";
    return TEXT_INPUT_TYPES.has(type);
  }
  const ce =
    typeof el.getAttribute === "function"
      ? el.getAttribute("contenteditable")
      : null;
  return ce === "" || ce === "true";
}

export function isKeyboardNavigationKey(key: string): boolean {
  return NAV_KEYS.has(key);
}

export function resolveFocusRingTarget(
  active: Element | null
): HTMLElement | null {
  if (!active || typeof HTMLElement === "undefined") return null;
  if (!(active instanceof HTMLElement)) return null;
  if (active === document.body || active === document.documentElement) {
    return null;
  }
  if (
    active.classList.contains("aviala-select-item") ||
    active.dataset.focusRing === "none" ||
    active.closest('[data-focus-ring="none"]')
  ) {
    return null;
  }

  if (active.classList.contains("aviala-scroll-picker-column__scroll")) {
    const highlight = active
      .closest(".aviala-scroll-picker-column__viewport")
      ?.querySelector<HTMLElement>(".aviala-scroll-picker-column__highlight");
    return highlight ?? active;
  }

  if (active.classList.contains("aviala-datepicker-time__wheel-scroll")) {
    const highlight = active
      .closest(".aviala-datepicker-time__wheel")
      ?.querySelector<HTMLElement>(".aviala-datepicker-time__wheel-highlight");
    return highlight ?? active;
  }

  if (active.classList.contains("aviala-slider__thumb")) {
    const face = active.querySelector<HTMLElement>(".aviala-slider__thumb-face");
    return face ?? active;
  }

  if (isTextEditableElement(active)) {
    const shell = active.closest<HTMLElement>(
      ".aviala-input, .aviala-textarea, .aviala-datepicker-trigger"
    );
    if (shell) return shell;
  }

  return active;
}

export type FocusRingRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type FocusRingRadii = {
  tl: number;
  tr: number;
  br: number;
  bl: number;
};

export type FocusRingGeometry = {
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadius: string;
};

function isSameFocusRingGeometry(
  a: FocusRingGeometry,
  b: FocusRingGeometry
): boolean {
  return (
    Math.abs(a.x - b.x) < 0.5 &&
    Math.abs(a.y - b.y) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5 &&
    a.borderRadius === b.borderRadius
  );
}

function concentricRadius(r: number, offset: number, maxRadius: number): number {
  const base = Number.isFinite(r) && r > 0 ? r + offset : 4;
  return Math.max(0, Math.min(base, maxRadius));
}

export function computeFocusRingGeometry(
  rect: FocusRingRect,
  radii: FocusRingRadii,
  offset = 0
): FocusRingGeometry {
  const x = rect.left - offset;
  const y = rect.top - offset;
  const width = Math.max(0, rect.width + offset * 2);
  const height = Math.max(0, rect.height + offset * 2);
  const maxR = Math.min(width, height) / 2;
  const tl = concentricRadius(radii.tl, offset, maxR);
  const tr = concentricRadius(radii.tr, offset, maxR);
  const br = concentricRadius(radii.br, offset, maxR);
  const bl = concentricRadius(radii.bl, offset, maxR);
  return {
    x,
    y,
    width,
    height,
    borderRadius: `${tl}px ${tr}px ${br}px ${bl}px`,
  };
}

function parsePixelRadius(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function readTargetRadii(target: HTMLElement): FocusRingRadii {
  const cs = getComputedStyle(target);
  return {
    tl: parsePixelRadius(cs.borderTopLeftRadius),
    tr: parsePixelRadius(cs.borderTopRightRadius),
    br: parsePixelRadius(cs.borderBottomRightRadius),
    bl: parsePixelRadius(cs.borderBottomLeftRadius),
  };
}

function readFocusOffset(): number {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue("--focus-ring-offset")
    .trim();
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isTargetVisibleInView(target: HTMLElement, rect: DOMRect): boolean {
  if (!target.isConnected || rect.width < 1 || rect.height < 1) return false;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (rect.right <= 0 || rect.left >= vw || rect.bottom <= 0 || rect.top >= vh) {
    return false;
  }

  let ancestor = target.parentElement;
  while (ancestor && ancestor !== document.documentElement) {
    const cs = getComputedStyle(ancestor);
    const clipsY = cs.overflowY === "auto" || cs.overflowY === "scroll";
    const clipsX = cs.overflowX === "auto" || cs.overflowX === "scroll";
    if (clipsY || clipsX) {
      const aRect = ancestor.getBoundingClientRect();
      if (
        clipsY &&
        (rect.bottom <= aRect.top || rect.top >= aRect.bottom)
      ) {
        return false;
      }
      if (
        clipsX &&
        (rect.right <= aRect.left || rect.left >= aRect.right)
      ) {
        return false;
      }
    }
    ancestor = ancestor.parentElement;
  }
  return true;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Gate `.aviala-focus-ring` to true keyboard modality and drive the singleton
 * Spatial Focus Ring Overlay (with pure CSS `outline` fallback when not mounted).
 */
export function initKeyboardFocus(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;

  const globalStore = window as unknown as Record<
    string,
    (() => void) | undefined
  >;
  globalStore[CLEANUP_KEY]?.();
  document
    .querySelectorAll(`.${OVERLAY_CLASS}`)
    .forEach((node) => node.remove());

  const controller = new AbortController();
  const { signal } = controller;
  const root = document.documentElement;
  let kbdActive = false;
  let overlay: HTMLDivElement | null = null;
  let currentTarget: HTMLElement | null = null;
  let lastGeometry: FocusRingGeometry | null = null;
  let overlayVisible = false;
  let rafId = 0;
  let pendingMode: "focus" | "track" | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let ignoreInitialResize = false;

  const ensureOverlay = (): HTMLDivElement | null => {
    if (!document.body) return null;
    if (!overlay || !overlay.isConnected) {
      overlay = document.createElement("div");
      overlay.className = OVERLAY_CLASS;
      overlay.setAttribute("aria-hidden", "true");
      overlay.dataset.visible = "false";
      overlay.dataset.motion = "snap";
      document.body.appendChild(overlay);
      root.setAttribute(OVERLAY_ATTR, "");
    }
    return overlay;
  };

  const detachResizeObserver = () => {
    if (resizeObserver) {
      resizeObserver.disconnect();
    }
  };

  const hideOverlay = () => {
    overlayVisible = false;
    currentTarget = null;
    detachResizeObserver();
    if (overlay) {
      overlay.dataset.visible = "false";
    }
  };

  const applyGeometry = (el: HTMLDivElement, geom: FocusRingGeometry) => {
    el.style.width = `${geom.width}px`;
    el.style.height = `${geom.height}px`;
    el.style.borderRadius = geom.borderRadius;
    el.style.transform = `translate3d(${geom.x}px, ${geom.y}px, 0)`;
  };

  const syncOverlay = (mode: "focus" | "track") => {
    if (!kbdActive) {
      hideOverlay();
      return;
    }

    const target = resolveFocusRingTarget(document.activeElement);
    if (!target) {
      hideOverlay();
      return;
    }

    const rect = target.getBoundingClientRect();
    if (!isTargetVisibleInView(target, rect)) {
      hideOverlay();
      return;
    }

    const el = ensureOverlay();
    if (!el) return;

    const radii = readTargetRadii(target);
    const offset = readFocusOffset();
    const geom = computeFocusRingGeometry(rect, radii, offset);

    if (
      overlayVisible &&
      target === currentTarget &&
      lastGeometry &&
      isSameFocusRingGeometry(geom, lastGeometry)
    ) {
      return;
    }

    if (target !== currentTarget) {
      detachResizeObserver();
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver =
          resizeObserver ??
          new ResizeObserver(() => {
            if (ignoreInitialResize) {
              ignoreInitialResize = false;
              return;
            }
            scheduleSync("track");
          });
        ignoreInitialResize = true;
        resizeObserver.observe(target);
      }
    }

    const reduced = prefersReducedMotion();
    if (reduced) {
      el.dataset.motion = "reduced";
      applyGeometry(el, geom);
      el.dataset.visible = "true";
    } else if (mode === "track" && overlayVisible && target === currentTarget) {
      el.dataset.motion = "track";
      applyGeometry(el, geom);
      el.dataset.visible = "true";
    } else if (overlayVisible && lastGeometry) {
      const prevCx = lastGeometry.x + lastGeometry.width / 2;
      const prevCy = lastGeometry.y + lastGeometry.height / 2;
      const nextCx = geom.x + geom.width / 2;
      const nextCy = geom.y + geom.height / 2;
      const dist = Math.hypot(nextCx - prevCx, nextCy - prevCy);

      if (dist <= MAX_GLIDE_DISTANCE_PX) {
        el.dataset.motion = "glide";
        applyGeometry(el, geom);
        el.dataset.visible = "true";
      } else {
        const startGeom = computeFocusRingGeometry(rect, radii, offset + 10);
        el.dataset.motion = "snap";
        el.dataset.visible = "false";
        applyGeometry(el, startGeom);
        void getComputedStyle(el).transform;
        el.dataset.motion = "pop";
        applyGeometry(el, geom);
        el.dataset.visible = "true";
      }
    } else {
      const startGeom = computeFocusRingGeometry(rect, radii, offset + 10);
      el.dataset.motion = "snap";
      el.dataset.visible = "false";
      applyGeometry(el, startGeom);
      void getComputedStyle(el).transform;
      el.dataset.motion = "pop";
      applyGeometry(el, geom);
      el.dataset.visible = "true";
    }

    currentTarget = target;
    lastGeometry = geom;
    overlayVisible = true;
  };

  const scheduleSync = (mode: "focus" | "track") => {
    pendingMode = pendingMode === "focus" ? "focus" : mode;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const resolvedMode = pendingMode ?? mode;
      pendingMode = null;
      rafId = 0;
      syncOverlay(resolvedMode);
    });
  };

  const setKeyboard = (on: boolean) => {
    kbdActive = on;
    if (on) {
      root.setAttribute(KBD_ATTR, "");
      scheduleSync("focus");
    } else {
      root.removeAttribute(KBD_ATTR);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      pendingMode = null;
      hideOverlay();
    }
  };

  window.addEventListener(
    "keydown",
    (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (
        event.key === "Meta" ||
        event.key === "Control" ||
        event.key === "Alt" ||
        event.key === "Shift"
      ) {
        return;
      }
      if (
        isTextEditableElement(event.target) &&
        !isKeyboardNavigationKey(event.key)
      ) {
        if (kbdActive) setKeyboard(false);
        return;
      }
      setKeyboard(true);
    },
    { capture: true, signal }
  );

  window.addEventListener("pointerdown", () => setKeyboard(false), {
    capture: true,
    signal,
  });
  window.addEventListener("touchstart", () => setKeyboard(false), {
    capture: true,
    passive: true,
    signal,
  });
  window.addEventListener("blur", () => setKeyboard(false), { signal });

  window.addEventListener(
    "focusin",
    () => {
      if (kbdActive) scheduleSync("focus");
    },
    { capture: true, signal }
  );
  window.addEventListener(
    "focusout",
    () => {
      if (kbdActive) scheduleSync("focus");
    },
    { capture: true, signal }
  );
  window.addEventListener(
    "scroll",
    () => {
      if (kbdActive && overlayVisible) scheduleSync("track");
    },
    { capture: true, signal }
  );
  window.addEventListener(
    "resize",
    () => {
      if (kbdActive && overlayVisible) scheduleSync("track");
    },
    { signal }
  );

  globalStore[CLEANUP_KEY] = () => {
    controller.abort();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    detachResizeObserver();
    overlay?.remove();
    overlay = null;
  };
}
