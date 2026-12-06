import { Tabs, TabsList, TabsTab } from "@ui-sdk/react/tabs";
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
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import { cloneAvialaIconElement } from "../lib/clone-aviala-icon";
import { cn } from "../lib/utils";
import { spiralDebugId } from "../lib/spiral-debug";
import { useThemeLayoutKey } from "../theme/theme-provider";
import { buttonVariants, type ButtonMode } from "./button";
import { Typography } from "./typography";

/** Figma Components → Structure Navigation → Tab `Style` */
export type TabStyle = "default" | "card" | "tiled";

/** Figma Components → Structure Navigation → Tab `Background` */
export type TabBackground = "none" | "default";

type TabContextValue = {
  style: TabStyle;
  disabled?: boolean;
};

const TabContext = createContext<TabContextValue | null>(null);

function useTabContext() {
  const ctx = useContext(TabContext);
  if (!ctx) {
    throw new Error("TabItem must be used within Tab");
  }
  return ctx;
}

/** Map TabItem Style + active → nested Button mode (Figma TabItem uses Button). */
function tabItemButtonMode(style: TabStyle, active: boolean): ButtonMode {
  if (style === "tiled") return active ? "second" : "noBackgroundCustom";
  // Card active: theme text via noBackground; white top-radius fill + ears via CSS.
  if (style === "card") return active ? "noBackground" : "noBackgroundCustom";
  return active ? "noBackground" : "noBackgroundCustom";
}

function useTabState(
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

type IndicatorMetrics = {
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
};

function applyTabIndicatorMetrics(
  el: HTMLSpanElement,
  metrics: IndicatorMetrics,
  instant = false
) {
  if (instant) el.setAttribute("data-instant", "true");
  el.style.setProperty("--_tab-indicator-measured-width", `${metrics.width}px`);
  el.style.transform = `translate(${metrics.x}px, ${metrics.y}px)`;
  el.dataset.visible = metrics.visible ? "true" : "false";
  if (instant) {
    void el.offsetWidth;
    el.removeAttribute("data-instant");
  }
}

function measureTabIndicator(
  list: HTMLElement,
  indicator: HTMLElement
): IndicatorMetrics | null {
  const active = list.querySelector<HTMLElement>(
    '.aviala-tab-item[data-active="true"]:not([data-disabled="true"])'
  );
  if (!active) {
    return { x: 0, y: 0, width: 0, height: 0, visible: false };
  }

  const control =
    active.querySelector<HTMLElement>(".aviala-tab-item__control") ?? active;
  const listRect = list.getBoundingClientRect();
  const controlRect = control.getBoundingClientRect();
  const itemRect = active.getBoundingClientRect();
  const styles = getComputedStyle(list);
  // Read resolved CSS dimensions so rem/calc and zero-valued tokens work.
  const previousWidth = indicator.style.getPropertyValue(
    "--_tab-indicator-measured-width"
  );
  const previousTransition = indicator.style.transition;
  indicator.style.transition = "none";
  indicator.style.removeProperty("--_tab-indicator-measured-width");
  const indicatorStyles = getComputedStyle(indicator);
  const height = Number.parseFloat(indicatorStyles.height) || 0;
  const tokenWidth = Number.parseFloat(indicatorStyles.width) || 0;
  if (previousWidth)
    indicator.style.setProperty(
      "--_tab-indicator-measured-width",
      previousWidth
    );
  void indicator.offsetWidth;
  indicator.style.transition = previousTransition;
  const legacyInset = Number.parseFloat(
    styles.getPropertyValue("--tab-indicator-inset-inline")
  );
  const width = Number.isFinite(legacyInset)
    ? Math.max(0, controlRect.width - legacyInset * 2)
    : tokenWidth;
  const inset = (controlRect.width - width) / 2;

  return {
    x: controlRect.left - listRect.left + list.scrollLeft + inset,
    y: itemRect.bottom - listRect.top + list.scrollTop - height,
    width,
    height,
    visible: true,
  };
}

function useTabIndicator(
  listRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  layoutKey: string | null,
  value: string
) {
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const isInitial = useRef(true);

  const sync = useCallback(
    (instant: boolean) => {
      const list = listRef.current;
      const el = indicatorRef.current;
      if (!list || !el || !enabled) {
        if (el) el.dataset.visible = "false";
        return;
      }
      const metrics = measureTabIndicator(list, el);
      if (metrics) applyTabIndicatorMetrics(el, metrics, instant);
    },
    [enabled, listRef]
  );

  useLayoutEffect(() => {
    if (!enabled) {
      if (indicatorRef.current) indicatorRef.current.dataset.visible = "false";
      return;
    }
    sync(isInitial.current);
    isInitial.current = false;
  }, [enabled, layoutKey, sync, value]);

  useEffect(() => {
    if (!enabled) return;
    const list = listRef.current;
    if (!list) return;

    const onResize = () => sync(true);
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(onResize)
        : null;
    ro?.observe(list);
    list.addEventListener("scroll", onResize, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      ro?.disconnect();
      list.removeEventListener("scroll", onResize);
      window.removeEventListener("resize", onResize);
    };
  }, [enabled, listRef, sync]);

  return indicatorRef;
}

function renderTabIcon(node: ReactNode): ReactNode {
  if (!node) return null;
  const content = cloneAvialaIconElement(node, {
    level: "text",
    biggerSize: true,
  });
  return <span className="aviala-tab-item__icon">{content}</span>;
}

/** Figma Card TabItem ear vectors (1866:38024 / 1866:38019) — 8×8 in a 2×8 frame. */
function TabCardEar({ side }: { side: "start" | "end" }) {
  const d =
    side === "start"
      ? "M8 8L0 8C4 8 8 5.5 8 0L8 8Z"
      : "M0 8L8 8C4 8 0 5.5 0 0L0 8Z";
  return (
    <span className="aviala-tab-item__ear" data-side={side} aria-hidden>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="8"
        height="8"
        viewBox="0 0 8 8"
        fill="none"
      >
        <path d={d} fill="currentColor" />
      </svg>
    </span>
  );
}

/**
 * The animated underline for the default style. Rendered inside the tab list so
 * it can be measured against the selected item.
 */
function TabIndicatorLayer({
  listRef,
  enabled,
  layoutKey,
  value,
}: {
  listRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  layoutKey: string | null;
  value: string;
}) {
  const indicatorRef = useTabIndicator(listRef, enabled, layoutKey, value);
  if (!enabled) return null;
  return (
    <span
      ref={indicatorRef}
      className="aviala-tab-indicator"
      aria-hidden
      data-visible="false"
    />
  );
}

export type TabProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onChange" | "style"
> & {
  /** Figma `Style` */
  style?: TabStyle;
  /** Figma `Background` */
  background?: TabBackground;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  /** Leading accessory (Figma SoltRight — visual start). */
  startSlot?: ReactNode;
  /** Trailing accessory (Figma SoltLeft / SoltLeft2 — visual end). */
  endSlot?: ReactNode;
};

/** Figma Components → Structure Navigation → Tab */
export const Tab = forwardRef<HTMLDivElement, TabProps>(
  (
    {
      className,
      style: tabStyle = "default",
      background = "none",
      value: valueProp,
      defaultValue,
      onValueChange,
      disabled,
      startSlot,
      endSlot,
      children,
      onKeyDown,
      ...props
    },
    ref
  ) => {
    const [value, setValue] = useTabState(
      valueProp,
      defaultValue,
      onValueChange
    );
    const layoutKey = useThemeLayoutKey();
    const listRef = useRef<HTMLDivElement | null>(null);
    const showIndicator = tabStyle === "default";
    const ctx = useMemo<TabContextValue>(
      () => ({ style: tabStyle, disabled }),
      [tabStyle, disabled]
    );

    return (
      <TabContext.Provider value={ctx}>
        <Tabs
          ref={ref}
          className={cn("aviala-tab", className)}
          data-style={tabStyle}
          data-background={background}
          value={value === "" ? null : value}
          onValueChange={(next) => {
            if (next != null) setValue(next);
          }}
          {...spiralDebugId("tab")}
          {...props}
        >
          {startSlot != null && startSlot !== false ? (
            <div className="aviala-tab__slot" data-slot="start">
              {startSlot}
            </div>
          ) : null}
          <TabsList
            ref={listRef}
            className="aviala-tab__list"
            onKeyDown={onKeyDown}
            {...spiralDebugId("tab.list")}
          >
            <TabIndicatorLayer
              listRef={listRef}
              enabled={showIndicator}
              layoutKey={layoutKey}
              value={value}
            />
            {children}
          </TabsList>
          {endSlot != null && endSlot !== false ? (
            <div className="aviala-tab__slot" data-slot="end">
              {endSlot}
            </div>
          ) : null}
        </Tabs>
      </TabContext.Provider>
    );
  }
);
Tab.displayName = "Tab";

export type TabItemProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "value" | "children"
> & {
  value: string;
  leftIcon?: ReactNode;
  children?: ReactNode;
};

/** Figma Components → Structure Navigation → TabItem (nested Button). */
export const TabItem = forwardRef<HTMLButtonElement, TabItemProps>(
  (
    {
      className,
      value,
      leftIcon,
      disabled: disabledProp,
      children,
      onClick,
      ...props
    },
    ref
  ) => {
    const ctx = useTabContext();
    const disabled = Boolean(ctx.disabled || disabledProp);

    return (
      <TabsTab
        ref={ref}
        value={value}
        disabled={disabled}
        onClick={onClick}
        {...props}
        render={(elementProps, state) => {
          const {
            children: _children,
            ref: controlRef,
            ...controlProps
          } = elementProps;
          const mode = tabItemButtonMode(ctx.style, state.selected);
          const showCardEars = ctx.style === "card" && state.selected;

          return (
            <span
              className={cn("aviala-tab-item", className)}
              data-active={state.selected ? "true" : "false"}
              data-style={ctx.style}
              data-disabled={state.disabled ? "true" : undefined}
              {...spiralDebugId("tab.item")}
            >
              {showCardEars ? <TabCardEar side="start" /> : null}
              <button
                {...controlProps}
                ref={controlRef}
                type="button"
                role="tab"
                data-size="regular"
                className={cn(
                  buttonVariants({ mode }),
                  "aviala-tab-item__control"
                )}
                {...spiralDebugId("tab.item.control")}
              >
                {renderTabIcon(leftIcon)}
                {children != null && children !== false ? (
                  <Typography
                    level="text"
                    as="span"
                    className="aviala-tab-item__label"
                  >
                    {children}
                  </Typography>
                ) : null}
              </button>
              {showCardEars ? <TabCardEar side="end" /> : null}
            </span>
          );
        }}
      />
    );
  }
);
TabItem.displayName = "TabItem";
