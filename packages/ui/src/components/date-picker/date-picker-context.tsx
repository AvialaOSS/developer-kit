import {
  createContext,
  useContext,
  type MutableRefObject,
  type ReactNode,
} from "react";

import type { DateRange } from "./date-utils";

/** Figma Components → Information Collect → DatePicker Input */
export type DatePickerSize = "regular" | "big";
export type DatePickerMode = "single" | "range";
export type DatePickerPanel = "date" | "time" | "month";
export type DatePickerTimeValue = { hours: number; minutes: number };

export type DatePickerRangeSlot = "start" | "end";

export type DatePickerContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled?: boolean;
  size: DatePickerSize;
  mode: DatePickerMode;
  viewMonth: Date;
  setViewMonth: (month: Date) => void;
  singleValue?: Date;
  rangeValue: DateRange;
  activeRangeSlot: DatePickerRangeSlot;
  setActiveRangeSlot: (slot: DatePickerRangeSlot) => void;
  selectDate: (
    date: Date,
    options?: { close?: boolean; switchToTime?: boolean; pointer?: boolean }
  ) => void;
  commitTypedValue: (text: string) => boolean;
  minDate?: Date;
  maxDate?: Date;
  focusedDay: Date | null;
  setFocusedDay: (date: Date | null) => void;
  enableTime: boolean;
  activePanel: DatePickerPanel;
  setActivePanel: (panel: DatePickerPanel) => void;
  endActivePanel: DatePickerPanel;
  setEndActivePanel: (panel: DatePickerPanel) => void;
  timeValue: DatePickerTimeValue;
  setTimeValue: (value: DatePickerTimeValue) => void;
  endTimeValue: DatePickerTimeValue;
  setEndTimeValue: (value: DatePickerTimeValue) => void;
  revealDay: (date: Date) => void;
  rangeColumn?: DatePickerRangeSlot;
  /** The element that opened the popover, used to restore focus on close. */
  triggerRef: MutableRefObject<HTMLElement | null>;
  /**
   * Set when focus is being restored programmatically. The editable input
   * consumes it so its `onFocus` does not immediately reopen the popover.
   */
  restoreFocusRef: MutableRefObject<boolean>;
};

const DatePickerContext = createContext<DatePickerContextValue | null>(null);

export function DatePickerProvider({
  value,
  children,
}: {
  value: DatePickerContextValue;
  children: ReactNode;
}) {
  return (
    <DatePickerContext.Provider value={value}>
      {children}
    </DatePickerContext.Provider>
  );
}

export function useDatePickerContext() {
  const context = useContext(DatePickerContext);
  if (!context) {
    throw new Error(
      "DatePicker compound components must be used within DatePicker."
    );
  }
  return context;
}
