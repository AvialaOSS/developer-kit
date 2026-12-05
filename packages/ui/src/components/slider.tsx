import { slider as sliderPrimitive } from "@ui-sdk/core/slider";
import {
  usePart,
  usePrimitive,
  type PrimitiveHandle,
} from "@ui-sdk/react/primitive";
import type {
  SliderState,
  SliderThumbState,
  SliderValueChangeDetails,
  SliderValueCommitDetails,
} from "@ui-sdk/react/slider";
import { cva, type VariantProps } from "class-variance-authority";
import {
  forwardRef,
  useLayoutEffect,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "../lib/utils";
import { OverlayPointerSvg, TOOLTIP_POINTER } from "./overlay-pointer";
import { typographyVariants } from "./typography";

/** Figma Components → Information Collect → Slider (384:21585) */
export type SliderSize = "default" | "big";
export type SliderType = "default" | "range";

const sliderVariants = cva("aviala-slider", {
  variants: {
    size: {
      default: "",
      big: "aviala-slider--size-big",
    },
    type: {
      default: "",
      range: "",
    },
  },
  defaultVariants: {
    size: "default",
    type: "default",
  },
});

export type SliderProps = Omit<
  ComponentPropsWithoutRef<"span">,
  "value" | "defaultValue" | "onChange"
> &
  VariantProps<typeof sliderVariants> & {
    /** Figma `Type` — single thumb vs range (two thumbs) */
    type?: SliderType;
    /** Figma volume popover and other vertical tracks — `horizontal` (default) or `vertical`. */
    orientation?: "horizontal" | "vertical";
    /** The value: one number for a single thumb, two for a range. */
    value?: number[];
    /** The value at first, when uncontrolled. */
    defaultValue?: number[];
    /** Runs while the value changes. */
    onValueChange?: (value: number[]) => void;
    /** Runs once an interaction that changed the value ends. */
    onValueCommit?: (value: number[]) => void;
    min?: number;
    max?: number;
    step?: number;
    /** How far Page Up, Page Down and Shift with an arrow key move. */
    largeStep?: number;
    /** How many steps apart neighbouring thumbs stay. */
    minStepsBetweenThumbs?: number;
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    /** The name every thumb value submits under. */
    name?: string;
    /** The id of a form to belong to, when it isn't inside that form. */
    form?: string;
    /** Visually reverses the axis. */
    inverted?: boolean;
    /**
     * When true, hovering a thumb (and while dragging it) shows a value
     * tooltip bound to that thumb.
     */
    showValueTooltip?: boolean;
    /** Format the value tooltip label. Defaults to `String(value)`. */
    formatValueTooltip?: (value: number, index: number) => ReactNode;
  };

type SliderHandle = PrimitiveHandle<typeof sliderPrimitive>;
type SliderDirection = "ltr" | "rtl";

const clampPercent = (value: number) =>
  Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;

function indicatorStyle(
  state: SliderState,
  min: number,
  max: number,
  inverted: boolean,
  rtl: boolean
): CSSProperties {
  const values = Array.isArray(state.value) ? state.value : [state.value];
  const range = max - min || 1;
  const startValue = values.length > 1 ? values[0] : min;
  const endValue = values[values.length - 1] ?? startValue;
  const start = clampPercent(((startValue - min) / range) * 100);
  const end = clampPercent(((endValue - min) / range) * 100);
  const size = Math.max(0, end - start);

  const style = {
    position: "absolute",
    "--slider-indicator-start": `${start}%`,
    "--slider-indicator-size": `${size}%`,
  } as CSSProperties;

  if (state.orientation === "vertical") {
    style.left = 0;
    style.right = 0;
    if (inverted) {
      style.top = `${start}%`;
      style.bottom = `${100 - end}%`;
    } else {
      style.bottom = `${start}%`;
      style.top = `${100 - end}%`;
    }
  } else {
    style.top = 0;
    style.bottom = 0;
    if (rtl) {
      style.right = `${start}%`;
      style.left = `${100 - end}%`;
    } else {
      style.left = `${start}%`;
      style.right = `${100 - end}%`;
    }
  }

  return style;
}

function thumbWrapperStyle(
  state: SliderThumbState,
  inverted: boolean,
  rtl: boolean
): CSSProperties {
  const percent = clampPercent(state.percent);
  const style = {
    position: "absolute",
    "--slider-thumb-position": `${percent}%`,
  } as CSSProperties;

  if (state.orientation === "vertical") {
    style.left = "50%";
    if (inverted) {
      style.top = `${percent}%`;
      style.translate = "-50% -50%";
    } else {
      style.bottom = `${percent}%`;
      style.translate = "-50% 50%";
    }
  } else {
    style.top = "50%";
    if (rtl) {
      style.right = `${percent}%`;
      style.translate = "50% -50%";
    } else {
      style.left = `${percent}%`;
      style.translate = "-50% -50%";
    }
  }

  return style;
}

function SliderValueTooltip({
  open,
  children,
}: {
  open: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className="aviala-slider__value-tooltip"
      data-state={open ? "instant-open" : "closed"}
      aria-hidden={!open}
    >
      <span
        className={cn(
          "aviala-slider__value-tooltip__surface",
          typographyVariants({ level: "caption" })
        )}
        style={{
          color: "var(--tooltip-content-fg, var(--tooltip-color-text-default))",
        }}
      >
        {children}
      </span>
      <span className="aviala-slider__value-tooltip__arrow" aria-hidden>
        <OverlayPointerSvg
          className="aviala-tooltip-content__arrow"
          width={TOOLTIP_POINTER.width}
          height={TOOLTIP_POINTER.height}
          path={TOOLTIP_POINTER.path}
        />
      </span>
    </span>
  );
}

function SliderThumbPart({
  handle,
  index,
  showValueTooltip,
  formatValueTooltip,
  forceTooltipOpen,
  onActivate,
  inverted,
  rtl,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  name,
  form,
  required,
}: {
  handle: SliderHandle;
  index: number;
  showValueTooltip: boolean;
  formatValueTooltip?: (value: number, index: number) => ReactNode;
  forceTooltipOpen: boolean;
  onActivate: () => void;
  inverted: boolean;
  rtl: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  name?: string;
  form?: string;
  required?: boolean;
}) {
  const [hoverOpen, setHoverOpen] = useState(false);
  const tooltipOpen = Boolean(
    showValueTooltip && (forceTooltipOpen || hoverOpen)
  );

  const input = usePart(
    handle,
    "thumb-input",
    { index },
    {
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
    },
    "input"
  );

  return usePart(
    handle,
    "thumb",
    { index },
    {
      render: (elementProps: Record<string, any>, state: SliderThumbState) => {
        const {
          style: _positionStyle,
          className: thumbClassName,
          ...thumbProps
        } = elementProps;
        const label = formatValueTooltip
          ? formatValueTooltip(state.thumbValue, index)
          : String(state.thumbValue);
        const wrapperStyle = thumbWrapperStyle(state, inverted, rtl);
        if (_positionStyle?.zIndex != null) {
          wrapperStyle.zIndex = _positionStyle.zIndex;
        }

        return (
          <span style={wrapperStyle}>
            <span
              {...thumbProps}
              className={cn(
                thumbClassName,
                "aviala-slider__thumb aviala-focus-ring"
              )}
              onPointerDown={(event) => {
                onActivate();
                thumbProps.onPointerDown?.(event);
              }}
              onPointerEnter={
                showValueTooltip ? () => setHoverOpen(true) : undefined
              }
              onPointerLeave={
                showValueTooltip ? () => setHoverOpen(false) : undefined
              }
            >
              <span className="aviala-slider__thumb-face" aria-hidden />
              {showValueTooltip ? (
                <SliderValueTooltip open={tooltipOpen}>
                  {label}
                </SliderValueTooltip>
              ) : null}
              {input}
              {name !== undefined ? (
                <input
                  type="hidden"
                  name={name}
                  value={String(state.thumbValue)}
                  form={form}
                  readOnly
                  required={required || undefined}
                  disabled={state.disabled || undefined}
                />
              ) : null}
            </span>
          </span>
        );
      },
    },
    "span"
  );
}

export const Slider = forwardRef<HTMLSpanElement, SliderProps>(
  (
    {
      className,
      size = "default",
      type = "default",
      disabled,
      value,
      defaultValue,
      min = 0,
      max = 100,
      step,
      largeStep,
      minStepsBetweenThumbs,
      onValueChange,
      onValueCommit,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture,
      showValueTooltip = false,
      formatValueTooltip,
      orientation,
      inverted = false,
      dir,
      required,
      readOnly,
      name,
      form,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      children: _children,
      ...props
    },
    ref
  ) => {
    const resolvedType = type ?? "default";
    const resolvedSize = size ?? "default";
    const isRange = resolvedType === "range";
    const resolvedDefaultValue = defaultValue ?? (isRange ? [25, 75] : [50]);
    const normalizedDefaultValue =
      isRange && resolvedDefaultValue.length < 2
        ? [resolvedDefaultValue[0] ?? min, max]
        : resolvedDefaultValue;
    const thumbCount = isRange
      ? Math.max(2, value?.length ?? defaultValue?.length ?? 2)
      : 1;

    // Pointer is down on the slider — keep the active thumb's value tooltip open.
    const [pointerDown, setPointerDown] = useState(false);
    const [activeThumbIndex, setActiveThumbIndex] = useState<number | null>(
      null
    );
    // Keep value transitions off until the browser has painted the real
    // thumb/range insets — otherwise remount/reload animates from position 0.
    const valueTransitionAxisKey = `${resolvedType}:${orientation ?? "horizontal"}`;
    const [valueTransitionGate, setValueTransitionGate] = useState({
      axisKey: valueTransitionAxisKey,
      ready: false,
    });
    const valueTransitionReady =
      valueTransitionGate.axisKey === valueTransitionAxisKey &&
      valueTransitionGate.ready;

    useLayoutEffect(() => {
      let frame2 = 0;
      const frame1 = requestAnimationFrame(() => {
        frame2 = requestAnimationFrame(() => {
          setValueTransitionGate({
            axisKey: valueTransitionAxisKey,
            ready: true,
          });
        });
      });
      return () => {
        cancelAnimationFrame(frame1);
        cancelAnimationFrame(frame2);
      };
    }, [valueTransitionAxisKey]);

    const baseDir: SliderDirection | undefined =
      dir === "rtl" ? "rtl" : dir === "ltr" ? "ltr" : undefined;
    const effectiveDir: SliderDirection | undefined = inverted
      ? baseDir === "rtl"
        ? "ltr"
        : "rtl"
      : baseDir;
    const rtl = effectiveDir === "rtl";

    const handle = usePrimitive(sliderPrimitive, {
      value,
      defaultValue: value == null ? normalizedDefaultValue : undefined,
      onValueChange: (
        next: number | number[],
        details: SliderValueChangeDetails
      ) => {
        if (showValueTooltip && details.thumb != null) {
          setActiveThumbIndex(details.thumb);
        }
        onValueChange?.(Array.isArray(next) ? next : [next]);
      },
      onValueCommit: (
        next: number | number[],
        _details: SliderValueCommitDetails
      ) => {
        onValueCommit?.(Array.isArray(next) ? next : [next]);
      },
      min,
      max,
      step,
      largeStep,
      minStepsBetweenThumbs,
      orientation,
      disabled,
      readOnly,
      required,
      form,
    });

    const endPointer = () => {
      setPointerDown(false);
      setActiveThumbIndex(null);
    };

    const handlePointerDown = (event: ReactPointerEvent<HTMLSpanElement>) => {
      if (showValueTooltip) setPointerDown(true);
      onPointerDown?.(event);
      handle.api.internal.press(event.nativeEvent, event.currentTarget);
    };

    const handlePointerUp = (event: ReactPointerEvent<HTMLSpanElement>) => {
      endPointer();
      onPointerUp?.(event);
    };

    const handlePointerCancel = (event: ReactPointerEvent<HTMLSpanElement>) => {
      endPointer();
      onPointerCancel?.(event);
    };

    const handleLostPointerCapture = (
      event: ReactPointerEvent<HTMLSpanElement>
    ) => {
      endPointer();
      onLostPointerCapture?.(event);
    };

    const indicator = usePart(
      handle,
      "indicator",
      {},
      {
        className: "aviala-slider__range",
        render: (elementProps: Record<string, any>, state: SliderState) => {
          const { style: _indicatorStyle, ...indicatorProps } =
            elementProps;
          return (
            <span
              {...indicatorProps}
              style={indicatorStyle(state, min, max, inverted, rtl)}
            />
          );
        },
      },
      "span"
    );

    const track = usePart(
      handle,
      "track",
      {},
      { className: "aviala-slider__track", children: indicator },
      "span"
    );

    const formInput = usePart(
      handle,
      "input",
      {},
      required ? { required: true } : {},
      "input"
    );

    const thumbs = Array.from({ length: thumbCount }, (_, index) => {
      const forceTooltipOpen =
        pointerDown &&
        (activeThumbIndex === index ||
          (activeThumbIndex == null && thumbCount === 1 && index === 0));

      return (
        <SliderThumbPart
          key={index}
          handle={handle}
          index={index}
          showValueTooltip={Boolean(showValueTooltip && !disabled)}
          formatValueTooltip={formatValueTooltip}
          forceTooltipOpen={forceTooltipOpen}
          onActivate={() => setActiveThumbIndex(index)}
          inverted={inverted}
          rtl={rtl}
          ariaLabel={ariaLabel}
          ariaLabelledBy={ariaLabelledBy}
          ariaDescribedBy={ariaDescribedBy}
          name={name}
          form={form}
          required={required}
        />
      );
    });

    return usePart(
      handle,
      "root",
      {},
      {
        ref,
        className: cn(
          sliderVariants({ size: resolvedSize, type: resolvedType }),
          className
        ),
        dir: effectiveDir,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        onPointerDown: handlePointerDown,
        onPointerMove,
        onPointerUp: handlePointerUp,
        onPointerCancel: handlePointerCancel,
        onLostPointerCapture: handleLostPointerCapture,
        children: (
          <>
            {track}
            {thumbs}
            {formInput}
          </>
        ),
        render: (elementProps: Record<string, any>, state: SliderState) => {
          const {
            "data-disabled": _dataDisabled,
            "data-dragging": _dataDragging,
            ...rootProps
          } = elementProps;

          return (
            <span
              {...rootProps}
              data-orientation={state.orientation}
              data-disabled={state.disabled ? "true" : undefined}
              data-dragging={state.dragging ? "true" : undefined}
              data-size={resolvedSize}
              data-type={resolvedType}
              data-inverted={inverted ? "true" : undefined}
              data-value-transition={
                valueTransitionReady ? "true" : undefined
              }
              data-value-tooltip={showValueTooltip ? "true" : undefined}
            />
          );
        },
        ...props,
      },
      "span"
    );
  }
);
Slider.displayName = "Slider";