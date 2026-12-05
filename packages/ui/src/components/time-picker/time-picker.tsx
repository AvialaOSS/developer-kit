import {
  PopoverContent as UiPopoverContent,
  type PopoverContentState,
} from "@ui-sdk/react/popover";
import { TimeAndDateClock } from "@aviala-design/icons";
import {
  forwardRef,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";
import { useCloseSuppression } from "../../lib/use-close-suppression";
import { usePopupFocusReturn } from "../../lib/use-popup-focus-return";
import { useOverlayPortalContainer } from "../../overlay/overlay-container";
import {
  Popover,
  PopoverTrigger,
  type PopoverChangeDetails,
} from "../popover";
import { OverlayStateContext } from "../overlay-state";
import { renderSlotIcon } from "../../lib/render-slot-icon";
import { useLocaleMessages } from "../../locale";
import { formatTimeValue } from "../date-picker/date-utils";
import { typographyVariants } from "../typography";
import { useResolvedControlError } from "../form-field-context";
import {
  TimePickerProvider,
  useTimePickerContext,
  type TimePickerSize,
  type TimePickerValue,
} from "./time-picker-context";
import { TimePickerWheels } from "./time-picker-wheels";

export type { TimePickerSize, TimePickerValue } from "./time-picker-context";

export type TimePickerProps = {
  /** Show seconds; omitted seconds start at zero. Defaults to false. */
  showSeconds?: boolean;
  children: ReactNode;
  value?: TimePickerValue;
  defaultValue?: TimePickerValue;
  onValueChange?: (value: TimePickerValue) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  size?: TimePickerSize;
  className?: string;
};

export function TimePicker({
  children,
  value: valueProp,
  defaultValue = { hours: 17, minutes: 0 },
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  size = "regular",
  showSeconds = false,
  className,
}: TimePickerProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [internalValue, setInternalValue] =
    useState<TimePickerValue>(defaultValue);

  const isOpenControlled = openProp !== undefined;
  const open = isOpenControlled ? openProp : internalOpen;
  const sourceValue = valueProp !== undefined ? valueProp : internalValue;
  const value = useMemo(
    () =>
      showSeconds
        ? { ...sourceValue, seconds: sourceValue.seconds ?? 0 }
        : sourceValue,
    [sourceValue, showSeconds]
  );

  const setValue = useCallback(
    (next: TimePickerValue) => {
      if (valueProp === undefined) {
        setInternalValue(next);
      }
      onValueChange?.(next);
    },
    [onValueChange, valueProp]
  );

  const { shouldCommitOpenChange } = useCloseSuppression({ open, disabled });
  const triggerRef = useRef<HTMLElement | null>(null);
  const getTrigger = useCallback(() => triggerRef.current, []);
  const { handleOpenChange: handlePopupFocusReturn } = usePopupFocusReturn({
    getTrigger,
  });

  const handleOpenChange = useCallback(
    (nextOpen: boolean, details?: PopoverChangeDetails) => {
      if (!shouldCommitOpenChange(nextOpen)) {
        details?.cancel();
        return;
      }
      if (!isOpenControlled) {
        setInternalOpen(nextOpen);
      }
      handlePopupFocusReturn(nextOpen, details);
      onOpenChange?.(nextOpen);
    },
    [
      handlePopupFocusReturn,
      isOpenControlled,
      onOpenChange,
      shouldCommitOpenChange,
    ]
  );

  const contextValue = useMemo(
    () => ({
      open,
      disabled,
      size,
      showSeconds,
      value,
      setValue,
      triggerRef,
    }),
    [disabled, open, size, showSeconds, value, setValue, triggerRef]
  );

  return (
    <TimePickerProvider value={contextValue}>
      <Popover
        open={open}
        onOpenChange={handleOpenChange}
        modal={false}
      >
        <div className={cn("inline-flex", className)}>{children}</div>
      </Popover>
    </TimePickerProvider>
  );
}

export type TimePickerTriggerProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "value"
> & {
  size?: TimePickerSize;
  allRound?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  placeholder?: string;
  error?: boolean;
  displayValue?: string | null;
};

export const TimePickerTrigger = forwardRef<
  HTMLButtonElement,
  TimePickerTriggerProps
>(
  (
    {
      className,
      size: sizeProp,
      allRound = false,
      leftIcon,
      rightIcon,
      placeholder,
      error,
      displayValue,
      disabled: disabledProp,
      ...props
    },
    ref
  ) => {
    const locale = useLocaleMessages("TimePicker");
    const {
      open,
      disabled: disabledContext,
      size: sizeContext,
      showSeconds,
      value,
      triggerRef,
    } = useTimePickerContext();
    const size = sizeProp ?? sizeContext;
    const disabled = disabledProp ?? disabledContext;
    const resolvedError = useResolvedControlError(error);
    const setRefs = useCallback(
      (node: HTMLButtonElement | null) => {
        triggerRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref, triggerRef]
    );
    const resolvedPlaceholder = placeholder ?? locale.placeholder;
    const formatted =
      displayValue !== undefined
        ? displayValue
        : formatTimeValue(
            value.hours,
            value.minutes,
            showSeconds ? (value.seconds ?? 0) : undefined
          );
    const hasValue = formatted != null && formatted !== "";

    return (
      <PopoverTrigger asChild>
        <button
          ref={setRefs}
          type="button"
          className={cn(
            "aviala-timepicker-trigger aviala-focus-ring",
            className
          )}
          data-size={size}
          data-all-round={allRound ? "true" : "false"}
          data-state={open ? "open" : "closed"}
          data-error={resolvedError ? "true" : undefined}
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="dialog"
          {...props}
        >
          {renderSlotIcon(
            leftIcon ?? (
              <TimeAndDateClock level="text" biggerSize aria-hidden />
            ),
            "aviala-timepicker-trigger__slot"
          )}
          <span className="aviala-timepicker-trigger__field">
            <span
              className={cn(
                "aviala-timepicker-trigger__value",
                typographyVariants({ level: "text" })
              )}
              data-placeholder={hasValue ? undefined : "true"}
            >
              {hasValue ? formatted : resolvedPlaceholder}
            </span>
          </span>
          {renderSlotIcon(rightIcon, "aviala-timepicker-trigger__slot")}
        </button>
      </PopoverTrigger>
    );
  }
);
TimePickerTrigger.displayName = "TimePickerTrigger";

export type TimePickerContentProps = ComponentPropsWithoutRef<"div"> & {
  portalled?: boolean;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  alignOffset?: number;
  collisionPadding?: number;
  arrowPadding?: number;
  /** Kept for API compatibility with the former Radix content. */
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: Event) => void;
  onFocusOutside?: (event: Event) => void;
  onInteractOutside?: (event: Event) => void;
  forceMount?: boolean;
  asChild?: boolean;
  avoidCollisions?: boolean;
  collisionBoundary?: Element | null | Array<Element | null>;
  sticky?: "partial" | "always";
  hideWhenDetached?: boolean;
  updatePositionStrategy?: "optimized" | "always";
  onPlaced?: (element: HTMLElement) => void;
  prioritizePosition?: boolean;
};

export const TimePickerContent = forwardRef<
  HTMLDivElement,
  TimePickerContentProps
>(
  (
    {
      className,
      children,
      portalled = true,
      side,
      sideOffset = 8,
      align = "start",
      alignOffset,
      collisionPadding,
      arrowPadding,
      style,
      onOpenAutoFocus: _onOpenAutoFocus,
      onCloseAutoFocus: _onCloseAutoFocus,
      onEscapeKeyDown: _onEscapeKeyDown,
      onPointerDownOutside: _onPointerDownOutside,
      onFocusOutside: _onFocusOutside,
      onInteractOutside: _onInteractOutside,
      forceMount: _forceMount,
      asChild: _asChild,
      avoidCollisions: _avoidCollisions,
      collisionBoundary: _collisionBoundary,
      sticky: _sticky,
      hideWhenDetached: _hideWhenDetached,
      updatePositionStrategy: _updatePositionStrategy,
      onPlaced: _onPlaced,
      prioritizePosition: _prioritizePosition,
      ...props
    },
    ref
  ) => {
    const overlayContainer = useOverlayPortalContainer();
    const overlayState = useContext(OverlayStateContext);
    const setContentRef = useCallback(
      (node: HTMLDivElement | null) => {
        if (overlayState) overlayState.current.content = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [overlayState, ref]
    );
    const contentStyle = {
      // Bridge Radix Popper's custom properties to the ones @ui-sdk/core sets.
      "--radix-popover-content-transform-origin": "var(--transform-origin)",
      "--radix-popover-content-available-width": "var(--available-width)",
      "--radix-popover-content-available-height": "var(--available-height)",
      "--radix-popover-trigger-width": "var(--anchor-width)",
      ...style,
    } as CSSProperties;

    return (
      <UiPopoverContent
        ref={setContentRef}
        className={cn("aviala-timepicker-content", className)}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        arrowPadding={arrowPadding}
        container={portalled ? overlayContainer : undefined}
        finalFocus="none"
        style={contentStyle}
        render={(
          elementProps: Record<string, any>,
          state: PopoverContentState
        ) => (
          <div {...elementProps} data-state={state.open ? "open" : "closed"} />
        )}
        {...props}
      >
        {children ?? <TimePickerPanel />}
      </UiPopoverContent>
    );
  }
);
TimePickerContent.displayName = "TimePickerContent";

export type TimePickerPanelProps = {
  className?: string;
};

export function TimePickerPanel({ className }: TimePickerPanelProps) {
  const locale = useLocaleMessages("TimePicker");
  const { value, setValue, showSeconds } = useTimePickerContext();

  // Hour/minute wheels already expose listbox + aria-activedescendant + Up/Down/
  // Home/End. The panel is a group so those widgets stay in browse mode; a
  // panel-level listbox would fight the two independent spin columns.
  return (
    <div
      className={cn("aviala-timepicker-panel", className)}
      role="group"
      aria-label={locale.panel}
    >
      <TimePickerWheels
        value={value}
        onChange={setValue}
        showSeconds={showSeconds}
      />
    </div>
  );
}

export type TimePickerFieldProps = Omit<
  TimePickerTriggerProps,
  "displayValue" | "defaultValue"
> & {
  showSeconds?: boolean;
  contentClassName?: string;
  panelClassName?: string;
  value?: TimePickerValue;
  defaultValue?: TimePickerValue;
  onValueChange?: (value: TimePickerValue) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  size?: TimePickerSize;
  className?: string;
};

/** Convenience field — trigger + time wheel panel. */
export function TimePickerField({
  contentClassName,
  panelClassName,
  className,
  size = "regular",
  showSeconds = false,
  allRound,
  leftIcon,
  rightIcon,
  placeholder,
  error,
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
}: TimePickerFieldProps) {
  return (
    <TimePicker
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      disabled={disabled}
      size={size}
      showSeconds={showSeconds}
      className={className}
    >
      <TimePickerTrigger
        size={size}
        allRound={allRound}
        leftIcon={leftIcon}
        rightIcon={rightIcon}
        placeholder={placeholder}
        error={error}
      />
      <TimePickerContent className={contentClassName}>
        <TimePickerPanel className={panelClassName} />
      </TimePickerContent>
    </TimePicker>
  );
}
