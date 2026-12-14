import {
  PopoverContent as UiPopoverContent,
  type PopoverContentState,
} from "@ui-sdk/react/popover";
import {
  DirectionArrowLeft,
  DirectionArrowLeftLight,
  DirectionArrowRight,
  DirectionArrowRightLight,
  TimeAndDateClock,
  TimeAndDateDate,
} from "@aviala-design/icons";
import {
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { cn } from "../../lib/utils";
import { useCloseSuppression } from "../../lib/use-close-suppression";
import { usePopupFocusReturn } from "../../lib/use-popup-focus-return";
import { useOverlayPortalContainer } from "../../overlay/overlay-container";
import {
  Popover,
  PopoverAnchor,
  PopoverTrigger,
  usePopoverAnchor,
  type PopoverChangeDetails,
} from "../popover";
import { OverlayStateContext } from "../overlay-state";
import { renderSlotIcon } from "../../lib/render-slot-icon";
import { useRtl } from "../../config";
import { useLocale, useLocaleMessages } from "../../locale";
import { typographyVariants } from "../typography";
import { useResolvedControlError } from "../form-field-context";
import {
  DatePickerProvider,
  useDatePickerContext,
  type DatePickerMode,
  type DatePickerPanel,
  type DatePickerRangeSlot,
  type DatePickerSize,
  type DatePickerTimeValue,
} from "./date-picker-context";
import {
  addMonths,
  applyTimeToDate,
  formatDisplayDate,
  formatDisplayDateTime,
  formatIsoDate,
  formatMonthYear,
  formatTimeValue,
  getCalendarDays,
  getRangeSelectionPosition,
  isDateDisabled,
  isDateInRange,
  isSameDay,
  isSameMonth,
  normalizeRange,
  parseDateInput,
  parseDateRangeInput,
  startOfDay,
  type DateRange,
  type RangeSelectionPosition,
} from "./date-utils";
import type { LocaleDatePicker } from "../../locale/interface";

import { SegmentatorGroup, SegmentatorItem } from "../segmentator";
import { DatePickerMonthYearWheels } from "./date-picker-month-wheels";
import { TimePickerWheels } from "../time-picker/time-picker-wheels";

export type {
  DatePickerMode,
  DatePickerPanel,
  DatePickerSize,
  DatePickerTimeValue,
} from "./date-picker-context";

type DatePickerBaseProps = {
  children: ReactNode;
  mode?: DatePickerMode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  size?: DatePickerSize;
  minDate?: Date;
  maxDate?: Date;
  className?: string;
  /** Figma DatePickerLIstGroup — footer date/time Segmentator */
  enableTime?: boolean;
  /** Explicit time overrides the selected Date's hours and minutes. */
  timeValue?: DatePickerTimeValue;
  /** Use a separate initial time; otherwise inherit it from the selected Date. */
  defaultTimeValue?: DatePickerTimeValue;
  onTimeChange?: (value: DatePickerTimeValue) => void;
};

export type DatePickerSingleProps = DatePickerBaseProps & {
  mode?: "single";
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (value: Date | undefined) => void;
};

export type DatePickerRangeProps = DatePickerBaseProps & {
  mode: "range";
  value?: DateRange;
  defaultValue?: DateRange;
  onValueChange?: (value: DateRange) => void;
};

export type DatePickerProps = DatePickerSingleProps | DatePickerRangeProps;

function getInitialViewMonth(
  mode: DatePickerMode,
  singleValue?: Date,
  rangeValue?: DateRange
): Date {
  if (mode === "single" && singleValue) return startOfDay(singleValue);
  if (mode === "range") {
    if (rangeValue?.from) return startOfDay(rangeValue.from);
    if (rangeValue?.to) return startOfDay(rangeValue.to);
  }
  return startOfDay(new Date());
}

/**
 * Radix Popover closes on `window` blur (e.g. focusing DevTools). Suppress only
 * blur-initiated closes; pointer-down and Escape must still dismiss on first interaction.
 */
export function DatePicker(props: DatePickerProps) {
  const {
    children,
    mode = "single",
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    disabled = false,
    size = "regular",
    minDate,
    maxDate,
    className,
    enableTime = true,
    timeValue: timeValueProp,
    defaultTimeValue,
    onTimeChange,
  } = props;

  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [internalSingle, setInternalSingle] = useState<Date | undefined>(() =>
    mode === "single"
      ? (props as DatePickerSingleProps).defaultValue
      : undefined
  );
  const [internalRange, setInternalRange] = useState<DateRange>(() =>
    mode === "range" ? ((props as DatePickerRangeProps).defaultValue ?? {}) : {}
  );
  const [rangeDraftFrom, setRangeDraftFrom] = useState<Date | undefined>(
    undefined
  );
  const [activePanel, setActivePanel] = useState<DatePickerPanel>("date");
  const [endActivePanel, setEndActivePanel] = useState<DatePickerPanel>("date");
  const [internalTime, setInternalTime] = useState<DatePickerTimeValue>(
    defaultTimeValue ?? { hours: 17, minutes: 0 }
  );
  const [internalEndTime, setInternalEndTime] = useState<DatePickerTimeValue>(
    () => defaultTimeValue ?? timeValueProp ?? { hours: 17, minutes: 0 }
  );

  const isOpenControlled = openProp !== undefined;
  const open = isOpenControlled ? openProp : internalOpen;

  const singleValue =
    mode === "single"
      ? (props as DatePickerSingleProps).value !== undefined
        ? (props as DatePickerSingleProps).value
        : internalSingle
      : undefined;

  const rangeValue =
    mode === "range"
      ? (props as DatePickerRangeProps).value !== undefined
        ? ((props as DatePickerRangeProps).value ?? {})
        : internalRange
      : { from: rangeDraftFrom };

  // A separately configured time keeps its own state. Otherwise the selected
  // Date is authoritative, including subsequent controlled value updates.
  const timeAnchor = mode === "single" ? singleValue : rangeValue.from;
  const timeValue =
    timeValueProp ??
    (defaultTimeValue === undefined && timeAnchor
      ? { hours: timeAnchor.getHours(), minutes: timeAnchor.getMinutes() }
      : internalTime);
  const endTimeAnchor = mode === "range" ? rangeValue.to : undefined;
  const endTimeValue =
    timeValueProp ??
    (defaultTimeValue === undefined && endTimeAnchor
      ? {
          hours: endTimeAnchor.getHours(),
          minutes: endTimeAnchor.getMinutes(),
        }
      : internalEndTime);

  const setTimeValue = useCallback(
    (next: DatePickerTimeValue) => {
      if (timeValueProp === undefined) {
        setInternalTime(next);
      }
      onTimeChange?.(next);

      // Keep committed Date in sync with the time wheels when a day is selected.
      if (!enableTime) return;
      if (mode === "single") {
        const current =
          (props as DatePickerSingleProps).value !== undefined
            ? (props as DatePickerSingleProps).value
            : internalSingle;
        if (!current) return;
        const controlled = (props as DatePickerSingleProps).value !== undefined;
        const merged = applyTimeToDate(current, next.hours, next.minutes);
        if (!controlled) {
          setInternalSingle(merged);
        }
        (props as DatePickerSingleProps).onValueChange?.(merged);
        return;
      }

      const currentRange =
        (props as DatePickerRangeProps).value !== undefined
          ? ((props as DatePickerRangeProps).value ?? {})
          : internalRange;
      if (!currentRange.from && !currentRange.to) return;
      const controlled = (props as DatePickerRangeProps).value !== undefined;
      const merged: DateRange = {
        from: currentRange.from
          ? applyTimeToDate(currentRange.from, next.hours, next.minutes)
          : undefined,
        to:
          timeValueProp !== undefined && currentRange.to
            ? applyTimeToDate(currentRange.to, next.hours, next.minutes)
            : currentRange.to,
      };
      if (!controlled) {
        setInternalRange(merged);
      }
      (props as DatePickerRangeProps).onValueChange?.(merged);
    },
    [
      enableTime,
      internalRange,
      internalSingle,
      mode,
      onTimeChange,
      props,
      timeValueProp,
    ]
  );

  const [viewMonth, setViewMonth] = useState(() =>
    getInitialViewMonth(
      mode,
      singleValue,
      mode === "range" ? rangeValue : undefined
    )
  );
  const [focusedDay, setFocusedDay] = useState<Date | null>(null);
  const [activeRangeSlot, setActiveRangeSlot] =
    useState<DatePickerRangeSlot>("start");

  const { shouldCommitOpenChange } = useCloseSuppression({ open, disabled });
  const triggerRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef(false);
  const getTrigger = useCallback(() => triggerRef.current, []);
  const markRestoreFocus = useCallback((target: HTMLElement) => {
    if (typeof document === "undefined") return;
    // An already-focused input fires no `onFocus`, so there is nothing to
    // suppress — and leaving the flag set would swallow the next real focus.
    if (document.activeElement === target) return;
    restoreFocusRef.current = true;
    // `focus()` runs right after this callback and the input consumes the flag
    // in its `onFocus`. Clear it on the next task so a failed focus cannot
    // swallow a later user focus.
    window.setTimeout(() => {
      restoreFocusRef.current = false;
    }, 0);
  }, []);
  // Closing must not hand focus back to the editable input on an outside
  // press: its `onFocus` would reopen the popover and keep the ring painted.
  const { handleOpenChange: handlePopupFocusReturn } = usePopupFocusReturn({
    getTrigger,
    beforeRestore: markRestoreFocus,
  });

  useEffect(() => {
    if (!open) {
      setRangeDraftFrom(undefined);
      setActivePanel("date");
      setEndActivePanel("date");
      setActiveRangeSlot("start");
      return;
    }

    setFocusedDay((current) => {
      if (current) return current;
      if (mode === "single" && singleValue) return startOfDay(singleValue);
      const rangeAnchor =
        mode === "range" ? (rangeValue.from ?? rangeValue.to) : undefined;
      if (rangeAnchor) return startOfDay(rangeAnchor);
      return startOfDay(new Date());
    });
  }, [mode, open, rangeValue.from, rangeValue.to, singleValue]);

  const blurActiveTriggerInput = useCallback(() => {
    if (typeof document === "undefined") return;
    const active = document.activeElement;
    if (
      active instanceof HTMLInputElement &&
      active.closest(".aviala-datepicker-trigger")
    ) {
      active.blur();
    }
  }, []);

  const handleOpenChange = useCallback(
    (nextOpen: boolean, details?: PopoverChangeDetails) => {
      if (!shouldCommitOpenChange(nextOpen)) {
        details?.cancel();
        return;
      }
      if (!isOpenControlled) {
        setInternalOpen(nextOpen);
      }
      if (!nextOpen && details?.reason === "outside-press") {
        blurActiveTriggerInput();
      }
      handlePopupFocusReturn(nextOpen, details);
      onOpenChange?.(nextOpen);
    },
    [
      blurActiveTriggerInput,
      handlePopupFocusReturn,
      isOpenControlled,
      onOpenChange,
      shouldCommitOpenChange,
    ]
  );

  const closeFromPointer = useCallback(() => {
    if (!shouldCommitOpenChange(false)) return;
    if (!isOpenControlled) {
      setInternalOpen(false);
    }
    blurActiveTriggerInput();
    onOpenChange?.(false);
  }, [
    blurActiveTriggerInput,
    isOpenControlled,
    onOpenChange,
    shouldCommitOpenChange,
  ]);

  const commitSingle = useCallback(
    (next: Date | undefined) => {
      if (mode !== "single") return;
      const controlled = (props as DatePickerSingleProps).value !== undefined;
      if (!controlled) {
        setInternalSingle(next);
      }
      (props as DatePickerSingleProps).onValueChange?.(next);
    },
    [mode, props]
  );

  const commitRange = useCallback(
    (next: DateRange) => {
      if (mode !== "range") return;
      const controlled = (props as DatePickerRangeProps).value !== undefined;
      if (!controlled) {
        setInternalRange(next);
      }
      (props as DatePickerRangeProps).onValueChange?.(next);
    },
    [mode, props]
  );

  const setEndTimeValue = useCallback(
    (next: DatePickerTimeValue) => {
      if (timeValueProp !== undefined) {
        setTimeValue(next);
        return;
      }
      setInternalEndTime(next);
      onTimeChange?.(next);
      if (!enableTime || mode !== "range") return;
      const currentRange =
        (props as DatePickerRangeProps).value !== undefined
          ? ((props as DatePickerRangeProps).value ?? {})
          : internalRange;
      if (!currentRange.to) return;
      commitRange({
        from: currentRange.from,
        to: applyTimeToDate(currentRange.to, next.hours, next.minutes),
      });
    },
    [
      commitRange,
      enableTime,
      internalRange,
      mode,
      onTimeChange,
      props,
      setTimeValue,
      timeValueProp,
    ]
  );

  const revealDay = useCallback(
    (day: Date) => {
      const target = new Date(day.getFullYear(), day.getMonth(), 1);
      const offset = monthDiff(viewMonth, target);
      const visibleMonths = mode === "range" ? 2 : 1;
      if (offset < 0) {
        setViewMonth(target);
      } else if (offset >= visibleMonths) {
        setViewMonth(addMonths(target, 1 - visibleMonths));
      }
    },
    [mode, viewMonth]
  );

  const commitTypedValue = useCallback(
    (text: string) => {
      const trimmed = text.trim();

      if (mode === "single") {
        if (!trimmed) {
          commitSingle(undefined);
          return true;
        }
        const parsed = parseDateInput(trimmed);
        if (!parsed) return false;
        if (isDateDisabled(parsed.date, minDate, maxDate)) return false;

        const hours = parsed.hours ?? timeValue.hours;
        const minutes = parsed.minutes ?? timeValue.minutes;
        if (enableTime && (parsed.hours != null || parsed.minutes != null)) {
          setTimeValue({ hours, minutes });
        }

        const next = enableTime
          ? applyTimeToDate(parsed.date, hours, minutes)
          : parsed.date;
        commitSingle(next);
        setViewMonth(new Date(next.getFullYear(), next.getMonth(), 1));
        setFocusedDay(startOfDay(next));
        return true;
      }

      if (!trimmed) {
        setRangeDraftFrom(undefined);
        commitRange({});
        return true;
      }

      const parsedRange = parseDateRangeInput(trimmed);
      if (!parsedRange) return false;
      if (
        parsedRange.from &&
        isDateDisabled(parsedRange.from, minDate, maxDate)
      ) {
        return false;
      }
      if (parsedRange.to && isDateDisabled(parsedRange.to, minDate, maxDate)) {
        return false;
      }

      const withTime = (date: Date, time: DatePickerTimeValue) =>
        enableTime ? applyTimeToDate(date, time.hours, time.minutes) : date;

      const next: DateRange = {
        from: parsedRange.from
          ? withTime(parsedRange.from, timeValue)
          : undefined,
        to: parsedRange.to ? withTime(parsedRange.to, endTimeValue) : undefined,
      };
      setRangeDraftFrom(
        next.to ? undefined : next.from ? startOfDay(next.from) : undefined
      );
      commitRange(next);
      const anchor = next.from ?? next.to;
      if (anchor) {
        setViewMonth(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
        setFocusedDay(startOfDay(anchor));
      }
      return true;
    },
    [
      commitRange,
      commitSingle,
      enableTime,
      endTimeValue,
      maxDate,
      minDate,
      mode,
      setTimeValue,
      timeValue.hours,
      timeValue.minutes,
    ]
  );

  const selectDate = useCallback(
    (
      date: Date,
      options?: { close?: boolean; switchToTime?: boolean; pointer?: boolean }
    ) => {
      if (disabled || isDateDisabled(date, minDate, maxDate)) return;
      const day = startOfDay(date);
      setFocusedDay(day);
      revealDay(day);

      // Range columns switch to time through their own footers.
      const switchToTime =
        options?.switchToTime ?? (enableTime && mode === "single");
      const shouldClose = options?.close ?? !enableTime;
      const dismiss = () =>
        options?.pointer ? closeFromPointer() : handleOpenChange(false);

      if (mode === "single") {
        const next = enableTime
          ? applyTimeToDate(day, timeValue.hours, timeValue.minutes)
          : day;
        commitSingle(next);
        if (switchToTime) {
          setActivePanel("time");
        } else if (shouldClose) {
          dismiss();
        }
        return;
      }

      const currentFrom = rangeDraftFrom ?? rangeValue.from;
      const currentTo = rangeValue.to;
      const withTime = (d: Date, time: DatePickerTimeValue) =>
        enableTime ? applyTimeToDate(d, time.hours, time.minutes) : d;
      const finishRange = (range: DateRange) => {
        commitRange({
          from: range.from ? withTime(range.from, timeValue) : undefined,
          to: range.to ? withTime(range.to, endTimeValue) : undefined,
        });
        setRangeDraftFrom(undefined);
        if (switchToTime) {
          setEndActivePanel("time");
        } else if (shouldClose) {
          dismiss();
        }
      };

      if (activeRangeSlot === "end" && currentFrom && currentTo) {
        finishRange(normalizeRange(currentFrom, day));
        return;
      }

      if (!currentFrom || (currentFrom && currentTo)) {
        setRangeDraftFrom(day);
        commitRange({ from: withTime(day, timeValue), to: undefined });
        setActiveRangeSlot("end");
        return;
      }

      if (isSameDay(day, currentFrom)) {
        finishRange({ from: day, to: day });
        return;
      }

      finishRange(normalizeRange(currentFrom, day));
    },
    [
      activeRangeSlot,
      closeFromPointer,
      commitRange,
      commitSingle,
      disabled,
      enableTime,
      endTimeValue,
      handleOpenChange,
      maxDate,
      minDate,
      mode,
      rangeDraftFrom,
      rangeValue.from,
      rangeValue.to,
      revealDay,
      timeValue,
    ]
  );

  const contextValue = useMemo(
    () => ({
      open,
      setOpen: handleOpenChange,
      disabled,
      size,
      mode,
      viewMonth,
      setViewMonth,
      singleValue,
      rangeValue:
        mode === "range"
          ? rangeDraftFrom
            ? { from: rangeDraftFrom, to: rangeValue.to }
            : rangeValue
          : rangeValue,
      activeRangeSlot,
      setActiveRangeSlot,
      selectDate,
      commitTypedValue,
      minDate,
      maxDate,
      focusedDay,
      setFocusedDay,
      enableTime,
      activePanel,
      setActivePanel,
      endActivePanel,
      setEndActivePanel,
      timeValue,
      setTimeValue,
      endTimeValue,
      setEndTimeValue,
      revealDay,
      triggerRef,
      restoreFocusRef,
    }),
    [
      activePanel,
      activeRangeSlot,
      commitTypedValue,
      disabled,
      enableTime,
      endActivePanel,
      endTimeValue,
      focusedDay,
      handleOpenChange,
      maxDate,
      minDate,
      mode,
      open,
      rangeDraftFrom,
      rangeValue,
      revealDay,
      selectDate,
      setEndTimeValue,
      singleValue,
      size,
      timeValue,
      setTimeValue,
      viewMonth,
    ]
  );

  return (
    <DatePickerProvider value={contextValue}>
      <Popover open={open} onOpenChange={handleOpenChange} modal={false}>
        <div className={cn("inline-flex", className)}>{children}</div>
      </Popover>
    </DatePickerProvider>
  );
}

export type DatePickerTriggerProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "size" | "onChange"
> & {
  size?: DatePickerSize;
  allRound?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  placeholder?: string;
  rangePlaceholder?: string;
  error?: boolean;
  displayValue?: ReactNode;
  rangeSeparator?: string;
  className?: string;
  /** When false, shows a read-only value instead of an editable input. Default true. */
  editable?: boolean;
};

function formatTriggerValue(
  mode: DatePickerMode,
  singleValue: Date | undefined,
  rangeValue: DateRange,
  enableTime: boolean,
  timeValue: DatePickerTimeValue,
  endTimeValue: DatePickerTimeValue,
  rangeSeparator: string
): string | null {
  if (mode === "single") {
    if (!singleValue) return null;
    return enableTime
      ? formatDisplayDateTime(singleValue, timeValue.hours, timeValue.minutes)
      : formatIsoDate(singleValue);
  }

  if (rangeValue.from && rangeValue.to) {
    return enableTime
      ? `${formatDisplayDateTime(rangeValue.from, timeValue.hours, timeValue.minutes)}${rangeSeparator}${formatDisplayDateTime(rangeValue.to, endTimeValue.hours, endTimeValue.minutes)}`
      : `${formatIsoDate(rangeValue.from)}${rangeSeparator}${formatIsoDate(rangeValue.to)}`;
  }

  if (rangeValue.from) {
    return enableTime
      ? `${formatDisplayDateTime(rangeValue.from, timeValue.hours, timeValue.minutes)}${rangeSeparator}…`
      : `${formatIsoDate(rangeValue.from)}${rangeSeparator}…`;
  }

  return null;
}

function formatRangeSlotValue(
  date: Date | undefined,
  enableTime: boolean,
  timeValue: DatePickerTimeValue
): string {
  if (!date) return "";
  return enableTime
    ? formatDisplayDateTime(date, timeValue.hours, timeValue.minutes)
    : formatIsoDate(date);
}

function splitRangePlaceholder(
  text: string,
  fallback: string
): [string, string] {
  for (const sep of [" 至 ", " - ", " – "]) {
    const idx = text.indexOf(sep);
    if (idx !== -1) {
      return [
        text.slice(0, idx).trim() || fallback,
        text.slice(idx + sep.length).trim() || fallback,
      ];
    }
  }
  return [fallback, fallback];
}

export const DatePickerTrigger = forwardRef<
  HTMLInputElement,
  DatePickerTriggerProps
>(
  (
    {
      className,
      size: sizeProp,
      allRound = false,
      leftIcon,
      rightIcon,
      placeholder,
      rangePlaceholder,
      error,
      displayValue,
      rangeSeparator = " - ",
      disabled: disabledProp,
      editable = true,
      onFocus,
      onBlur,
      onKeyDown,
      ...props
    },
    ref
  ) => {
    const locale = useLocaleMessages("DatePicker");
    const rtl = useRtl();
    const {
      open,
      setOpen,
      disabled: disabledContext,
      size: sizeContext,
      mode,
      singleValue,
      rangeValue,
      activeRangeSlot,
      setActiveRangeSlot,
      enableTime,
      timeValue,
      endTimeValue,
      commitTypedValue,
      triggerRef,
      restoreFocusRef,
    } = useDatePickerContext();
    const size = sizeProp ?? sizeContext;
    const disabled = disabledProp ?? disabledContext;
    const resolvedError = useResolvedControlError(error);
    const resolvedPlaceholder = placeholder ?? locale.placeholder;
    const resolvedRangePlaceholder =
      rangePlaceholder ?? locale.rangePlaceholder;
    const inputRef = useRef<HTMLInputElement>(null);
    const endInputRef = useRef<HTMLInputElement>(null);
    const editingRef = useRef(false);

    const setInputRefs = useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        triggerRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref, triggerRef]
    );

    /** Non-editable triggers open from a button, which is its own anchor. */
    const setTriggerRef = useCallback(
      (node: HTMLButtonElement | null) => {
        triggerRef.current = node;
      },
      [triggerRef]
    );

    const formatted =
      displayValue ??
      formatTriggerValue(
        mode,
        singleValue,
        rangeValue,
        enableTime,
        timeValue,
        endTimeValue,
        rangeSeparator
      );

    const defaultPlaceholder = enableTime
      ? locale.placeholderWithTime
      : resolvedPlaceholder;
    const emptyPlaceholder =
      mode === "range" ? resolvedRangePlaceholder : defaultPlaceholder;
    const formattedText = typeof formatted === "string" ? formatted : null;
    const startFormatted = formatRangeSlotValue(
      rangeValue.from,
      enableTime,
      timeValue
    );
    const endFormatted = formatRangeSlotValue(
      rangeValue.to,
      enableTime,
      endTimeValue
    );
    const [startPlaceholder, endPlaceholder] = splitRangePlaceholder(
      resolvedRangePlaceholder,
      defaultPlaceholder
    );
    const [draft, setDraft] = useState(formattedText ?? "");
    const [startDraft, setStartDraft] = useState(startFormatted);
    const [endDraft, setEndDraft] = useState(endFormatted);

    useEffect(() => {
      if (editingRef.current) return;
      setDraft(formattedText ?? "");
      setStartDraft(startFormatted);
      setEndDraft(endFormatted);
    }, [endFormatted, formattedText, startFormatted]);

    const commitDraft = useCallback(() => {
      const nextText = draft;
      const ok = commitTypedValue(nextText);
      if (!ok) {
        setDraft(formattedText ?? "");
      }
      return ok;
    }, [commitTypedValue, draft, formattedText]);

    const commitRangeSlotDraft = useCallback(
      (slot: DatePickerRangeSlot, nextStart: string, nextEnd: string) => {
        const rawStart = nextStart.trim();
        const rawEnd = nextEnd.trim();
        if (!rawStart && !rawEnd) {
          return commitTypedValue("");
        }
        const combined =
          rawStart && rawEnd
            ? `${rawStart}${rangeSeparator}${rawEnd}`
            : rawStart || rawEnd;
        const ok = commitTypedValue(combined);
        if (!ok) {
          if (slot === "start") setStartDraft(startFormatted);
          else setEndDraft(endFormatted);
        }
        return ok;
      },
      [commitTypedValue, endFormatted, rangeSeparator, startFormatted]
    );

    const openPicker = () => {
      if (disabled) return;
      setOpen(true);
    };

    const showEditableInput = editable && displayValue == null;
    const rangeArrowIcon = rtl ? (
      <DirectionArrowLeft aria-hidden />
    ) : (
      <DirectionArrowRight aria-hidden />
    );

    if (!showEditableInput) {
      const hasValue = formatted != null && formatted !== false;
      const isStructuredRange = mode === "range" && displayValue == null;
      return (
        <PopoverTrigger asChild>
          <button
            ref={setTriggerRef}
            type="button"
            className={cn(
              "aviala-datepicker-trigger aviala-focus-ring",
              className
            )}
            data-size={size}
            data-mode={mode}
            data-all-round={allRound ? "true" : "false"}
            data-state={open ? "open" : "closed"}
            data-error={resolvedError ? "true" : undefined}
            disabled={disabled}
            aria-expanded={open}
            aria-haspopup="dialog"
          >
            {renderSlotIcon(
              leftIcon ?? (
                <TimeAndDateDate level="text" biggerSize aria-hidden />
              ),
              "aviala-datepicker-trigger__slot"
            )}
            {isStructuredRange ? (
              <span className="aviala-datepicker-trigger__range">
                <span
                  className="aviala-datepicker-trigger__range-segment"
                  data-active={
                    open && activeRangeSlot === "start" ? "true" : undefined
                  }
                  onClick={() => setActiveRangeSlot("start")}
                >
                  <span
                    className={cn(
                      "aviala-datepicker-trigger__value",
                      typographyVariants({ level: "text" })
                    )}
                    data-placeholder={startFormatted ? undefined : "true"}
                  >
                    {startFormatted || startPlaceholder}
                  </span>
                </span>
                <span
                  className="aviala-datepicker-trigger__range-arrow"
                  aria-hidden
                >
                  {rangeArrowIcon}
                </span>
                <span
                  className="aviala-datepicker-trigger__range-segment"
                  data-active={
                    open && activeRangeSlot === "end" ? "true" : undefined
                  }
                  onClick={() => setActiveRangeSlot("end")}
                >
                  <span
                    className={cn(
                      "aviala-datepicker-trigger__value",
                      typographyVariants({ level: "text" })
                    )}
                    data-placeholder={endFormatted ? undefined : "true"}
                  >
                    {endFormatted || endPlaceholder}
                  </span>
                </span>
              </span>
            ) : (
              <span className="aviala-datepicker-trigger__field">
                <span
                  className={cn(
                    "aviala-datepicker-trigger__value",
                    typographyVariants({ level: "text" })
                  )}
                  data-placeholder={hasValue ? undefined : "true"}
                >
                  {hasValue ? formatted : emptyPlaceholder}
                </span>
              </span>
            )}
            {renderSlotIcon(rightIcon, "aviala-datepicker-trigger__slot")}
          </button>
        </PopoverTrigger>
      );
    }

    if (mode === "range") {
      const handleSegmentBlur =
        (slot: DatePickerRangeSlot) =>
        (event: React.FocusEvent<HTMLInputElement>) => {
          editingRef.current = false;
          window.setTimeout(() => {
            const active = document.activeElement;
            if (
              active?.closest(
                ".aviala-datepicker-content, .aviala-datepicker-trigger"
              )
            ) {
              return;
            }
            commitRangeSlotDraft(slot, startDraft, endDraft);
          }, 0);
          onBlur?.(event);
        };

      return (
        <PopoverAnchor asChild>
          <div
            className={cn(
              "aviala-datepicker-trigger aviala-focus-ring",
              className
            )}
            data-size={size}
            data-mode={mode}
            data-all-round={allRound ? "true" : "false"}
            data-state={open ? "open" : "closed"}
            data-error={resolvedError ? "true" : undefined}
            data-disabled={disabled ? "true" : undefined}
            onMouseDown={(event) => {
              if (disabled) return;
              if (
                event.target === inputRef.current ||
                event.target === endInputRef.current
              ) {
                return;
              }
              event.preventDefault();
              const target =
                activeRangeSlot === "end"
                  ? endInputRef.current
                  : inputRef.current;
              target?.focus();
              openPicker();
            }}
          >
            {renderSlotIcon(
              leftIcon ?? (
                <TimeAndDateDate level="text" biggerSize aria-hidden />
              ),
              "aviala-datepicker-trigger__slot"
            )}
            <div className="aviala-datepicker-trigger__range">
              <span
                className="aviala-datepicker-trigger__range-segment"
                data-active={
                  open && activeRangeSlot === "start" ? "true" : undefined
                }
                onMouseDown={() => setActiveRangeSlot("start")}
              >
                <input
                  ref={setInputRefs}
                  type="text"
                  className={cn(
                    "aviala-datepicker-trigger__input",
                    typographyVariants({ level: "text" })
                  )}
                  value={startDraft}
                  placeholder={startPlaceholder}
                  disabled={disabled}
                  aria-expanded={open}
                  aria-haspopup="dialog"
                  autoComplete="off"
                  spellCheck={false}
                  onMouseDown={() => {
                    if (!disabled && !open) openPicker();
                  }}
                  onChange={(event) => setStartDraft(event.target.value)}
                  onFocus={(event) => {
                    if (restoreFocusRef.current) {
                      restoreFocusRef.current = false;
                      editingRef.current = false;
                      onFocus?.(event);
                      return;
                    }
                    editingRef.current = true;
                    setActiveRangeSlot("start");
                    openPicker();
                    onFocus?.(event);
                  }}
                  onBlur={handleSegmentBlur("start")}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      commitRangeSlotDraft("start", startDraft, endDraft);
                      setActiveRangeSlot("end");
                      endInputRef.current?.focus();
                    }
                    if (event.key === "Escape") {
                      editingRef.current = false;
                      setStartDraft(startFormatted);
                      setEndDraft(endFormatted);
                      setOpen(false);
                    }
                    if (event.key === "ArrowDown" && !open) {
                      event.preventDefault();
                      openPicker();
                    }
                    onKeyDown?.(event);
                  }}
                  {...props}
                />
              </span>
              <span
                className="aviala-datepicker-trigger__range-arrow"
                aria-hidden
              >
                {rangeArrowIcon}
              </span>
              <span
                className="aviala-datepicker-trigger__range-segment"
                data-active={
                  open && activeRangeSlot === "end" ? "true" : undefined
                }
                onMouseDown={() => setActiveRangeSlot("end")}
              >
                <input
                  ref={endInputRef}
                  type="text"
                  className={cn(
                    "aviala-datepicker-trigger__input",
                    typographyVariants({ level: "text" })
                  )}
                  value={endDraft}
                  placeholder={endPlaceholder}
                  disabled={disabled}
                  aria-expanded={open}
                  aria-haspopup="dialog"
                  autoComplete="off"
                  spellCheck={false}
                  onMouseDown={() => {
                    if (!disabled && !open) openPicker();
                  }}
                  onChange={(event) => setEndDraft(event.target.value)}
                  onFocus={(event) => {
                    if (restoreFocusRef.current) {
                      restoreFocusRef.current = false;
                      editingRef.current = false;
                      onFocus?.(event);
                      return;
                    }
                    editingRef.current = true;
                    setActiveRangeSlot("end");
                    openPicker();
                    onFocus?.(event);
                  }}
                  onBlur={handleSegmentBlur("end")}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      commitRangeSlotDraft("end", startDraft, endDraft);
                    }
                    if (event.key === "Escape") {
                      editingRef.current = false;
                      setStartDraft(startFormatted);
                      setEndDraft(endFormatted);
                      setOpen(false);
                    }
                    if (event.key === "ArrowDown" && !open) {
                      event.preventDefault();
                      openPicker();
                    }
                    onKeyDown?.(event);
                  }}
                />
              </span>
            </div>
            {renderSlotIcon(rightIcon, "aviala-datepicker-trigger__slot")}
          </div>
        </PopoverAnchor>
      );
    }

    return (
      <PopoverAnchor asChild>
        <div
          className={cn(
            "aviala-datepicker-trigger aviala-focus-ring",
            className
          )}
          data-size={size}
          data-mode={mode}
          data-all-round={allRound ? "true" : "false"}
          data-state={open ? "open" : "closed"}
          data-error={resolvedError ? "true" : undefined}
          data-disabled={disabled ? "true" : undefined}
          onMouseDown={(event) => {
            if (disabled) return;
            if (event.target === inputRef.current) return;
            event.preventDefault();
            inputRef.current?.focus();
            openPicker();
          }}
        >
          {renderSlotIcon(
            leftIcon ?? <TimeAndDateDate level="text" biggerSize aria-hidden />,
            "aviala-datepicker-trigger__slot"
          )}
          <span className="aviala-datepicker-trigger__field">
            <input
              ref={setInputRefs}
              type="text"
              className={cn(
                "aviala-datepicker-trigger__input",
                typographyVariants({ level: "text" })
              )}
              value={draft}
              placeholder={emptyPlaceholder}
              disabled={disabled}
              aria-expanded={open}
              aria-haspopup="dialog"
              autoComplete="off"
              spellCheck={false}
              onMouseDown={() => {
                if (!disabled && !open) openPicker();
              }}
              onChange={(event) => setDraft(event.target.value)}
              onFocus={(event) => {
                // Focus restored by the popover close must not reopen it.
                if (restoreFocusRef.current) {
                  restoreFocusRef.current = false;
                  editingRef.current = false;
                  onFocus?.(event);
                  return;
                }
                editingRef.current = true;
                openPicker();
                onFocus?.(event);
              }}
              onBlur={(event) => {
                editingRef.current = false;
                window.setTimeout(() => {
                  const active = document.activeElement;
                  if (
                    active?.closest(
                      ".aviala-datepicker-content, .aviala-datepicker-trigger"
                    )
                  ) {
                    return;
                  }
                  commitDraft();
                }, 0);
                onBlur?.(event);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitDraft();
                }
                if (event.key === "Escape") {
                  editingRef.current = false;
                  setDraft(formattedText ?? "");
                  setOpen(false);
                }
                if (event.key === "ArrowDown" && !open) {
                  event.preventDefault();
                  openPicker();
                }
                onKeyDown?.(event);
              }}
              {...props}
            />
          </span>
          {renderSlotIcon(rightIcon, "aviala-datepicker-trigger__slot")}
        </div>
      </PopoverAnchor>
    );
  }
);
DatePickerTrigger.displayName = "DatePickerTrigger";

export type DatePickerContentProps = ComponentPropsWithoutRef<"div"> & {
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

export const DatePickerContent = forwardRef<
  HTMLDivElement,
  DatePickerContentProps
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
    const anchor = usePopoverAnchor();
    const { open } = useDatePickerContext();
    const contentRef = useRef<HTMLDivElement | null>(null);
    const setContentRef = useCallback(
      (node: HTMLDivElement | null) => {
        contentRef.current = node;
        if (overlayState) overlayState.current.content = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [overlayState, ref]
    );
    // The editable trigger opens the popover from the input rather than the
    // SDK's trigger, so move focus into the calendar ourselves.
    useEffect(() => {
      if (!open) return;
      const focusCalendar = () => {
        const element = contentRef.current;
        if (!element) return;
        const active = document.activeElement;
        if (active instanceof Node && element.contains(active)) return;
        const target =
          element.querySelector<HTMLElement>(
            '[role="gridcell"][tabindex="0"]'
          ) ?? element;
        target.focus();
      };
      focusCalendar();
      if (typeof requestAnimationFrame === "undefined") return;
      const frame = requestAnimationFrame(focusCalendar);
      return () => cancelAnimationFrame(frame);
    }, [open]);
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
        className={cn("aviala-datepicker-content", className)}
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        arrowPadding={arrowPadding}
        anchor={anchor ?? undefined}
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
        {children ?? <DatePickerCalendar />}
      </UiPopoverContent>
    );
  }
);
DatePickerContent.displayName = "DatePickerContent";

export type DatePickerCalendarProps = {
  className?: string;
};

function getFooterDateLabel(
  mode: DatePickerMode,
  singleValue: Date | undefined,
  rangeValue: DateRange,
  messages: LocaleDatePicker
): string {
  if (mode === "single") {
    return singleValue ? formatIsoDate(singleValue) : messages.selectDate;
  }
  if (rangeValue.from && rangeValue.to) {
    return `${formatIsoDate(rangeValue.from)}${messages.rangeTo}${formatIsoDate(rangeValue.to)}`;
  }
  if (rangeValue.from) {
    return `${formatIsoDate(rangeValue.from)}${messages.rangeTo}…`;
  }
  return messages.selectDateRange;
}

function DatePickerTimePanel() {
  const { timeValue, setTimeValue } = useDatePickerContext();

  return <TimePickerWheels value={timeValue} onChange={setTimeValue} />;
}

function DatePickerPanelFooter() {
  const locale = useLocaleMessages("DatePicker");
  const {
    mode,
    singleValue,
    rangeValue,
    enableTime,
    activePanel,
    setActivePanel,
    timeValue,
    rangeColumn,
  } = useDatePickerContext();

  if (!enableTime) return null;

  const panelValue = activePanel === "time" ? "time" : "date";
  const isRangeMode = mode === "range" && !rangeColumn;
  let dateLabel = getFooterDateLabel(mode, singleValue, rangeValue, locale);
  if (rangeColumn) {
    const date = rangeColumn === "start" ? rangeValue.from : rangeValue.to;
    const [startPlaceholder, endPlaceholder] = splitRangePlaceholder(
      locale.rangePlaceholder,
      locale.selectDate
    );
    dateLabel = date
      ? formatIsoDate(date)
      : rangeColumn === "start"
        ? startPlaceholder
        : endPlaceholder;
  }

  return (
    <div className="aviala-datepicker-footer-wrap">
      <SegmentatorGroup
        value={panelValue}
        onValueChange={(value) => setActivePanel(value as DatePickerPanel)}
        mode="nested"
        className="aviala-datepicker-footer"
        data-layout={isRangeMode ? "range" : "single"}
        data-active-panel={activePanel}
        aria-label={locale.dateTimeSwitch}
      >
        <SegmentatorItem
          value="date"
          leftIcon={<TimeAndDateDate level="text" biggerSize aria-hidden />}
          iconOnly={isRangeMode && panelValue === "time"}
        >
          {dateLabel}
        </SegmentatorItem>
        <SegmentatorItem
          value="time"
          leftIcon={<TimeAndDateClock level="text" biggerSize aria-hidden />}
          iconOnly={isRangeMode && panelValue === "date"}
        >
          {formatTimeValue(timeValue.hours, timeValue.minutes)}
        </SegmentatorItem>
      </SegmentatorGroup>
    </div>
  );
}

type MonthSlideDirection = "prev" | "next";

type MonthSlideState = {
  direction: MonthSlideDirection;
  outgoingMonth: Date;
};

type CalendarContentView = "date" | "month";

type ViewCrossfadeState = {
  outgoing: CalendarContentView;
};

type PanelKind = "date" | "time";

type PanelSlideState = {
  outgoing: PanelKind;
  direction: MonthSlideDirection;
};

function monthDiff(from: Date, to: Date): number {
  return (
    (to.getFullYear() - from.getFullYear()) * 12 +
    (to.getMonth() - from.getMonth())
  );
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

const DAYS_PER_WEEK = 7;

type WeekRangeSpan = { start: number; span: number };

function getWeekRangeSpan(
  week: readonly Date[],
  month: Date,
  from?: Date,
  to?: Date
): WeekRangeSpan | null {
  let start = -1;
  let end = -1;
  for (let index = 0; index < week.length; index++) {
    const day = week[index];
    if (isSameMonth(day, month) && isDateInRange(day, from, to)) {
      if (start === -1) start = index;
      end = index;
    }
  }
  return start === -1 ? null : { start, span: end - start + 1 };
}

function DatePickerRowRangePill({ span }: { span: WeekRangeSpan | null }) {
  const prevSpanRef = useRef<WeekRangeSpan | null>(span);
  const lastNonNullRef = useRef<WeekRangeSpan>(span ?? { start: 0, span: 1 });
  if (span !== null) {
    lastNonNullRef.current = span;
  }
  const prev = prevSpanRef.current;
  const shouldSlide = prev !== null && span !== null;
  const display = span ?? lastNonNullRef.current;

  useEffect(() => {
    prevSpanRef.current = span;
  }, [span]);

  return (
    <span
      className="aviala-datepicker-row__range"
      data-active={span ? "true" : "false"}
      data-slide={shouldSlide ? "true" : "false"}
      style={
        {
          "--_range-start": display.start,
          "--_range-span": display.span,
        } as CSSProperties
      }
      aria-hidden
    />
  );
}

function toCalendarWeeks(days: Date[]): Date[][] {
  const weeks: Date[][] = [];
  for (let index = 0; index < days.length; index += DAYS_PER_WEEK) {
    weeks.push(days.slice(index, index + DAYS_PER_WEEK));
  }
  return weeks;
}

function DatePickerCalendarColumn({
  pendingDayFocusRef,
}: {
  pendingDayFocusRef: MutableRefObject<boolean>;
}) {
  const calendarId = useId();
  const { code } = useLocale();
  const locale = useLocaleMessages("DatePicker");
  const rtl = useRtl();
  const PrevIcon = rtl ? DirectionArrowRightLight : DirectionArrowLeftLight;
  const NextIcon = rtl ? DirectionArrowLeftLight : DirectionArrowRightLight;
  const {
    mode,
    viewMonth,
    setViewMonth,
    singleValue,
    rangeValue,
    selectDate,
    minDate,
    maxDate,
    focusedDay,
    setFocusedDay,
    activePanel,
    setActivePanel,
    enableTime,
    revealDay,
    rangeColumn,
  } = useDatePickerContext();

  const today = useMemo(() => startOfDay(new Date()), []);
  const days = useMemo(() => getCalendarDays(viewMonth), [viewMonth]);
  const weeks = useMemo(() => toCalendarWeeks(days), [days]);
  const prevViewMonthRef = useRef(viewMonth);
  const dayGridRef = useRef<HTMLDivElement>(null);
  const [monthSlide, setMonthSlide] = useState<MonthSlideState | null>(null);
  /** Remount keys so prev/next icons replay exit→enter after each press. */
  const [prevNavAnimKey, setPrevNavAnimKey] = useState(0);
  const [nextNavAnimKey, setNextNavAnimKey] = useState(0);
  const [prevNavAnimating, setPrevNavAnimating] = useState(false);
  const [nextNavAnimating, setNextNavAnimating] = useState(false);
  const isMonthPanel = activePanel === "month";
  const isTimePanel = activePanel === "time" && enableTime;
  const targetContentView: CalendarContentView = isMonthPanel
    ? "month"
    : "date";
  const [contentView, setContentView] =
    useState<CalendarContentView>(targetContentView);
  const [viewCrossfade, setViewCrossfade] = useState<ViewCrossfadeState | null>(
    null
  );
  const [monthWheelLayoutKey, setMonthWheelLayoutKey] = useState(0);
  const contentViewRef = useRef(contentView);
  contentViewRef.current = contentView;

  const targetPanel: PanelKind = isTimePanel ? "time" : "date";
  const [panel, setPanel] = useState<PanelKind>(targetPanel);
  const [panelSlide, setPanelSlide] = useState<PanelSlideState | null>(null);
  const panelRef = useRef(panel);
  panelRef.current = panel;

  useLayoutEffect(() => {
    const previous = panelRef.current;
    if (targetPanel === previous) return;
    if (prefersReducedMotion()) {
      setPanel(targetPanel);
      setPanelSlide(null);
      panelRef.current = targetPanel;
      return;
    }
    setPanelSlide({
      outgoing: previous,
      direction: targetPanel === "time" ? "next" : "prev",
    });
    setPanel(targetPanel);
    panelRef.current = targetPanel;
  }, [targetPanel]);

  useLayoutEffect(() => {
    const previous = contentViewRef.current;
    if (targetContentView === previous) return;
    if (prefersReducedMotion()) {
      setContentView(targetContentView);
      setViewCrossfade(null);
      contentViewRef.current = targetContentView;
      return;
    }
    setViewCrossfade({ outgoing: previous });
    setContentView(targetContentView);
    contentViewRef.current = targetContentView;
  }, [targetContentView]);

  useLayoutEffect(() => {
    const previous = prevViewMonthRef.current;
    const diff = monthDiff(previous, viewMonth);
    prevViewMonthRef.current = viewMonth;
    if (
      diff === 0 ||
      prefersReducedMotion() ||
      contentView === "month" ||
      panel === "time"
    ) {
      setMonthSlide(null);
      return;
    }
    setMonthSlide({
      direction: diff > 0 ? "next" : "prev",
      outgoingMonth: previous,
    });
  }, [contentView, panel, viewMonth]);

  useLayoutEffect(() => {
    if (!pendingDayFocusRef.current || !focusedDay) return;
    const grid = dayGridRef.current;
    if (!grid) return;
    const target = grid.querySelector<HTMLButtonElement>(
      `button[data-day="${formatIsoDate(focusedDay)}"]:not([data-outside])`
    );
    if (!target || target.disabled) return;
    pendingDayFocusRef.current = false;
    target.focus();
  }, [focusedDay, days, monthSlide]);

  const outgoingWeeks = useMemo(
    () =>
      monthSlide
        ? toCalendarWeeks(getCalendarDays(monthSlide.outgoingMonth))
        : null,
    [monthSlide]
  );

  const handleDayKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    date: Date
  ) => {
    let deltaDays = 0;
    switch (event.key) {
      case "ArrowLeft":
        deltaDays = -1;
        break;
      case "ArrowRight":
        deltaDays = 1;
        break;
      case "ArrowUp":
        deltaDays = -7;
        break;
      case "ArrowDown":
        deltaDays = 7;
        break;
      case "Home":
      case "End":
      case "PageUp":
      case "PageDown":
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        selectDate(date);
        return;
      default:
        return;
    }

    event.preventDefault();

    let next: Date;
    if (event.key === "Home") {
      next = new Date(date.getFullYear(), date.getMonth(), 1);
    } else if (event.key === "End") {
      next = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    } else if (event.key === "PageUp") {
      next = addMonths(date, event.shiftKey ? -12 : -1);
    } else if (event.key === "PageDown") {
      next = addMonths(date, event.shiftKey ? 12 : 1);
    } else {
      next = new Date(date);
      next.setDate(next.getDate() + deltaDays);
      // Skip disabled days while moving in the same direction
      let guard = 0;
      while (isDateDisabled(next, minDate, maxDate) && guard < 366) {
        next.setDate(next.getDate() + (deltaDays > 0 ? 1 : -1));
        guard += 1;
      }
    }

    const normalized = startOfDay(next);
    if (isDateDisabled(normalized, minDate, maxDate)) return;

    pendingDayFocusRef.current = true;
    if (mode === "single") {
      selectDate(normalized, { close: false, switchToTime: false });
      return;
    }

    setFocusedDay(normalized);
    revealDay(normalized);
  };

  const stepMonth = isMonthPanel ? 12 : 1;

  const renderDateContent = () => (
    <>
      {/* Weekday labels stay outside the grid (aria-hidden). Promoting them to
          columnheader would require laying them out as the first grid row and is
          deferred to avoid a calendar CSS rewrite in this pass. */}
      <div className="aviala-datepicker-calendar__weekdays" aria-hidden>
        {locale.weekdays.map((label) => (
          <span
            key={label}
            className={cn(
              "aviala-datepicker-calendar__weekday",
              typographyVariants({ level: "caption" })
            )}
          >
            {label}
          </span>
        ))}
      </div>

      <div className="aviala-datepicker-calendar__grid-viewport">
        {monthSlide && outgoingWeeks ? (
          <div
            key={`out-${monthSlide.outgoingMonth.getFullYear()}-${monthSlide.outgoingMonth.getMonth()}`}
            className="aviala-datepicker-calendar__grid"
            data-slide-role="exit"
            data-slide={monthSlide.direction}
            aria-hidden
          >
            {outgoingWeeks.map((week) => (
              <div
                key={formatIsoDate(week[0])}
                className="aviala-datepicker-calendar__row"
              >
                {week.map((day) => {
                  const outside = !isSameMonth(day, monthSlide.outgoingMonth);
                  return (
                    <span
                      key={day.toISOString()}
                      className="aviala-datepicker-day"
                      data-outside={outside ? "true" : undefined}
                    >
                      <span
                        className={cn(
                          "aviala-datepicker-day__label",
                          typographyVariants({ level: "text" })
                        )}
                      >
                        {day.getDate()}
                      </span>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        ) : null}

        <div
          ref={dayGridRef}
          key={`in-${viewMonth.getFullYear()}-${viewMonth.getMonth()}`}
          className="aviala-datepicker-calendar__grid"
          role="grid"
          data-mode={mode}
          aria-labelledby={`${calendarId}-label`}
          data-slide-role={monthSlide ? "enter" : undefined}
          data-slide={monthSlide?.direction}
          onAnimationEnd={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.currentTarget.dataset.slideRole === "enter") {
              setMonthSlide(null);
            }
          }}
        >
          {weeks.map((week) => {
            const weekSpan =
              mode === "range"
                ? getWeekRangeSpan(
                    week,
                    viewMonth,
                    rangeValue.from,
                    rangeValue.to
                  )
                : null;
            return (
              <div
                key={formatIsoDate(week[0])}
                role="row"
                className="aviala-datepicker-calendar__row"
              >
                {mode === "range" ? (
                  <DatePickerRowRangePill span={weekSpan} />
                ) : null}
                {week.map((day) => {
                  const outside = !isSameMonth(day, viewMonth);
                  // Spill-over dates belong to the neighboring month's range.
                  const rangeOwned = mode === "range" && !outside;
                  const rangePos: RangeSelectionPosition =
                    mode === "range"
                      ? !rangeOwned
                        ? "none"
                        : getRangeSelectionPosition(
                            day,
                            rangeValue.from,
                            rangeValue.to
                          )
                      : singleValue && isSameDay(day, singleValue)
                        ? "single"
                        : "none";
                  const selected = rangePos !== "none";
                  const inRange =
                    rangeOwned &&
                    isDateInRange(day, rangeValue.from, rangeValue.to);
                  const isToday = isSameDay(day, today);
                  const dayDisabled = isDateDisabled(day, minDate, maxDate);
                  const focused = focusedDay
                    ? isSameDay(day, focusedDay)
                    : false;
                  const dayKey = formatIsoDate(day);

                  return (
                    <button
                      key={dayKey}
                      type="button"
                      role="gridcell"
                      data-day={dayKey}
                      tabIndex={
                        (focused || (!focusedDay && isToday)) &&
                        !(rangeColumn && outside)
                          ? 0
                          : -1
                      }
                      className="aviala-datepicker-day aviala-focus-ring"
                      data-outside={outside ? "true" : undefined}
                      data-selected={selected ? "true" : undefined}
                      data-in-range={inRange && !selected ? "true" : undefined}
                      data-range-pos={
                        rangePos !== "none" ? rangePos : undefined
                      }
                      data-today={isToday ? "true" : undefined}
                      data-disabled={dayDisabled ? "true" : undefined}
                      aria-label={formatDisplayDate(day, code)}
                      aria-selected={selected || undefined}
                      aria-disabled={dayDisabled || undefined}
                      disabled={dayDisabled}
                      onClick={(event) =>
                        selectDate(day, { pointer: event.detail !== 0 })
                      }
                      onFocus={() => setFocusedDay(day)}
                      onKeyDown={(event) => handleDayKeyDown(event, day)}
                    >
                      <span
                        className={cn(
                          "aviala-datepicker-day__label",
                          typographyVariants({ level: "text" })
                        )}
                      >
                        {day.getDate()}
                      </span>
                      {isToday ? (
                        <span
                          className="aviala-datepicker-day__today-dot"
                          aria-hidden
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );

  const renderContentView = (view: CalendarContentView) =>
    view === "month" ? (
      <DatePickerMonthYearWheels layoutKey={monthWheelLayoutKey} />
    ) : (
      renderDateContent()
    );

  const renderDatePanel = () => (
    <>
      <div className="aviala-datepicker-calendar__header">
        <button
          type="button"
          className="aviala-datepicker-calendar__nav aviala-focus-ring"
          aria-label={isMonthPanel ? locale.previousYear : locale.previousMonth}
          onClick={() => {
            if (!prefersReducedMotion()) {
              setPrevNavAnimKey((n) => n + 1);
              setPrevNavAnimating(true);
            }
            setViewMonth(addMonths(viewMonth, -stepMonth));
          }}
        >
          <span className="aviala-datepicker-calendar__nav-icon">
            <span
              key={prevNavAnimKey}
              className="aviala-datepicker-calendar__nav-icon-inner"
              data-anim={prevNavAnimating ? "prev" : undefined}
              onAnimationEnd={() => setPrevNavAnimating(false)}
            >
              <PrevIcon level="text" biggerSize aria-hidden />
            </span>
          </span>
        </button>
        <button
          type="button"
          id={`${calendarId}-label`}
          className={cn(
            "aviala-datepicker-calendar__title aviala-focus-ring",
            typographyVariants({ level: "subtitle" })
          )}
          data-active={isMonthPanel ? "true" : undefined}
          aria-expanded={isMonthPanel}
          aria-label={
            isMonthPanel ? locale.closeMonthYear : locale.selectMonthYear
          }
          onClick={() => setActivePanel(isMonthPanel ? "date" : "month")}
        >
          <span
            key={`${viewMonth.getFullYear()}-${viewMonth.getMonth()}`}
            className="aviala-datepicker-calendar__title-text"
            data-slide={isMonthPanel ? undefined : monthSlide?.direction}
          >
            {formatMonthYear(viewMonth, code)}
          </span>
        </button>
        <button
          type="button"
          className="aviala-datepicker-calendar__nav aviala-focus-ring"
          aria-label={isMonthPanel ? locale.nextYear : locale.nextMonth}
          onClick={() => {
            if (!prefersReducedMotion()) {
              setNextNavAnimKey((n) => n + 1);
              setNextNavAnimating(true);
            }
            setViewMonth(addMonths(viewMonth, stepMonth));
          }}
        >
          <span className="aviala-datepicker-calendar__nav-icon">
            <span
              key={nextNavAnimKey}
              className="aviala-datepicker-calendar__nav-icon-inner"
              data-anim={nextNavAnimating ? "next" : undefined}
              onAnimationEnd={() => setNextNavAnimating(false)}
            >
              <NextIcon level="text" biggerSize aria-hidden />
            </span>
          </span>
        </button>
      </div>

      <div className="aviala-datepicker-calendar__view-viewport">
        {viewCrossfade ? (
          <div
            key={`exit-${viewCrossfade.outgoing}`}
            className="aviala-datepicker-calendar__view"
            data-view-role="exit"
            data-view={viewCrossfade.outgoing}
            inert
            aria-hidden
          >
            {renderContentView(viewCrossfade.outgoing)}
          </div>
        ) : null}
        <div
          key={`enter-${contentView}`}
          className="aviala-datepicker-calendar__view"
          data-view-role={viewCrossfade ? "enter" : undefined}
          data-view={contentView}
          onAnimationEnd={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.currentTarget.dataset.viewRole === "enter") {
              setViewCrossfade(null);
              if (contentView === "month") {
                setMonthWheelLayoutKey((key) => key + 1);
              }
            }
          }}
        >
          {renderContentView(contentView)}
        </div>
      </div>
    </>
  );

  const renderPanel = (kind: PanelKind) =>
    kind === "time" ? <DatePickerTimePanel /> : renderDatePanel();

  return (
    <>
      <div className="aviala-datepicker-calendar__panel-viewport">
        {panelSlide ? (
          <div
            key={`panel-exit-${panelSlide.outgoing}`}
            className="aviala-datepicker-calendar__panel aviala-datepicker-calendar__body"
            data-panel-role="exit"
            data-slide={panelSlide.direction}
            data-panel={panelSlide.outgoing}
            inert
            aria-hidden
          >
            {renderPanel(panelSlide.outgoing)}
          </div>
        ) : null}
        <div
          key={`panel-enter-${panel}`}
          className="aviala-datepicker-calendar__panel aviala-datepicker-calendar__body"
          data-panel-role={panelSlide ? "enter" : undefined}
          data-slide={panelSlide?.direction}
          data-panel={panel}
          onAnimationEnd={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.currentTarget.dataset.panelRole === "enter") {
              setPanelSlide(null);
            }
          }}
        >
          {renderPanel(panel)}
        </div>
      </div>

      <DatePickerPanelFooter />
    </>
  );
}

export function DatePickerCalendar({ className }: DatePickerCalendarProps) {
  const locale = useLocaleMessages("DatePicker");
  const context = useDatePickerContext();
  const pendingDayFocusRef = useRef(false);
  const isRange = context.mode === "range";
  const endViewMonth = useMemo(
    () => addMonths(context.viewMonth, 1),
    [context.viewMonth]
  );

  const startContext = useMemo(
    () => ({ ...context, rangeColumn: "start" as const }),
    [context]
  );
  // The end column's month is an offset of the shared start month.
  const endContext = useMemo(
    () => ({
      ...context,
      rangeColumn: "end" as const,
      viewMonth: endViewMonth,
      setViewMonth: (month: Date) => context.setViewMonth(addMonths(month, -1)),
      activePanel: context.endActivePanel,
      setActivePanel: context.setEndActivePanel,
      timeValue: context.endTimeValue,
      setTimeValue: context.setEndTimeValue,
    }),
    [context, endViewMonth]
  );

  return (
    <div
      className={cn("aviala-datepicker-calendar", className)}
      data-columns={isRange ? "2" : undefined}
      role="group"
      aria-label={locale.calendar}
    >
      {isRange ? (
        <>
          <DatePickerProvider value={startContext}>
            <div
              className="aviala-datepicker-calendar__column"
              data-column="start"
            >
              <DatePickerCalendarColumn
                pendingDayFocusRef={pendingDayFocusRef}
              />
            </div>
          </DatePickerProvider>
          <DatePickerProvider value={endContext}>
            <div
              className="aviala-datepicker-calendar__column"
              data-column="end"
            >
              <DatePickerCalendarColumn
                pendingDayFocusRef={pendingDayFocusRef}
              />
            </div>
          </DatePickerProvider>
        </>
      ) : (
        <DatePickerCalendarColumn pendingDayFocusRef={pendingDayFocusRef} />
      )}
    </div>
  );
}

export type DatePickerFieldProps = Omit<
  DatePickerTriggerProps,
  "displayValue"
> & {
  contentClassName?: string;
  calendarClassName?: string;
  mode?: DatePickerMode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  size?: DatePickerSize;
  minDate?: Date;
  maxDate?: Date;
  className?: string;
  value?: Date | DateRange;
  defaultValue?: Date | DateRange;
  onValueChange?:
    ((value: Date | undefined) => void) | ((value: DateRange) => void);
  enableTime?: boolean;
  timeValue?: DatePickerTimeValue;
  defaultTimeValue?: DatePickerTimeValue;
  onTimeChange?: (value: DatePickerTimeValue) => void;
};

/** Convenience field — trigger + calendar panel. */
export function DatePickerField({
  contentClassName,
  calendarClassName,
  className,
  size = "regular",
  mode = "single",
  allRound,
  leftIcon,
  rightIcon,
  placeholder,
  rangePlaceholder,
  error,
  rangeSeparator,
  editable,
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  minDate,
  maxDate,
  enableTime = true,
  timeValue,
  defaultTimeValue,
  onTimeChange,
}: DatePickerFieldProps) {
  const pickerProps =
    mode === "range"
      ? {
          mode: "range" as const,
          value: value as DateRange | undefined,
          defaultValue: defaultValue as DateRange | undefined,
          onValueChange: onValueChange as
            ((value: DateRange) => void) | undefined,
          open,
          defaultOpen,
          onOpenChange,
          disabled,
          minDate,
          maxDate,
          enableTime,
          timeValue,
          defaultTimeValue,
          onTimeChange,
        }
      : {
          mode: "single" as const,
          value: value as Date | undefined,
          defaultValue: defaultValue as Date | undefined,
          onValueChange: onValueChange as
            ((value: Date | undefined) => void) | undefined,
          open,
          defaultOpen,
          onOpenChange,
          disabled,
          minDate,
          maxDate,
          enableTime,
          timeValue,
          defaultTimeValue,
          onTimeChange,
        };

  return (
    <DatePicker {...pickerProps} size={size} className={className}>
      <DatePickerTrigger
        size={size}
        allRound={allRound}
        leftIcon={leftIcon}
        rightIcon={rightIcon}
        placeholder={placeholder}
        rangePlaceholder={rangePlaceholder}
        error={error}
        rangeSeparator={rangeSeparator}
        editable={editable}
      />
      <DatePickerContent className={contentClassName}>
        <DatePickerCalendar className={calendarClassName} />
      </DatePickerContent>
    </DatePicker>
  );
}
