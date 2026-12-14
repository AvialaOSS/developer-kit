import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerTrigger,
  type DatePickerRangeProps,
} from "./date-picker";
import {
  useDatePickerContext,
  type DatePickerContextValue,
} from "./date-picker-context";

describe("DatePicker range row pill", () => {
  it("renders per-row range pills with contiguous column spans in range mode", () => {
    const html = renderToStaticMarkup(
      <DatePicker
        mode="range"
        open
        value={{
          from: new Date(2026, 11, 8),
          to: new Date(2026, 11, 17),
        }}
      >
        <DatePickerTrigger />
        <DatePickerContent portalled={false}>
          <DatePickerCalendar />
        </DatePickerContent>
      </DatePicker>
    );

    expect(html).toContain('class="aviala-datepicker-calendar__grid"');
    expect(html).toContain('data-mode="range"');
    expect(html).toContain('class="aviala-datepicker-calendar__row"');
    expect(html).toContain('class="aviala-datepicker-row__range"');
    expect(html).toContain("--_range-start:1;--_range-span:6");
    expect(html).toContain("--_range-start:0;--_range-span:4");
    expect(html).toContain('data-active="true"');
  });

  it("renders a single-cell range pill for a single selected day in range mode", () => {
    const html = renderToStaticMarkup(
      <DatePicker
        mode="range"
        open
        value={{
          from: new Date(2026, 11, 10),
          to: new Date(2026, 11, 10),
        }}
      >
        <DatePickerTrigger />
        <DatePickerContent portalled={false}>
          <DatePickerCalendar />
        </DatePickerContent>
      </DatePicker>
    );

    expect(html).toContain("--_range-start:3;--_range-span:1");
  });

  it("does not render range pills in single mode", () => {
    const html = renderToStaticMarkup(
      <DatePicker mode="single" open value={new Date(2026, 11, 10)}>
        <DatePickerTrigger />
        <DatePickerContent portalled={false}>
          <DatePickerCalendar />
        </DatePickerContent>
      </DatePicker>
    );

    expect(html).toContain('data-mode="single"');
    expect(html).not.toContain("aviala-datepicker-row__range");
    expect(html).not.toContain("aviala-datepicker-calendar__column");
  });
});

describe("DatePicker range dual columns", () => {
  const renderRange = (value: { from?: Date; to?: Date }) =>
    renderToStaticMarkup(
      <DatePicker mode="range" open value={value}>
        <DatePickerTrigger />
        <DatePickerContent portalled={false}>
          <DatePickerCalendar />
        </DatePickerContent>
      </DatePicker>
    );

  it("renders the start month and the following month side by side", () => {
    const html = renderRange({
      from: new Date(2026, 11, 28),
      to: new Date(2027, 0, 5),
    });

    expect(html).toContain('data-columns="2"');
    expect(html).toContain('data-column="start"');
    expect(html).toContain('data-column="end"');
    expect(html.indexOf("2026年12月")).toBeLessThan(html.indexOf("2027年1月"));
  });

  it("paints a cross-month range only on in-month days", () => {
    const html = renderRange({
      from: new Date(2026, 11, 28),
      to: new Date(2027, 0, 5),
    });
    const rangeDays = [
      ...html.matchAll(/data-day="([\d-]+)"[^>]*data-range-pos="(\w+)"/g),
    ].map((match) => `${match[1]}:${match[2]}`);

    expect(rangeDays).toEqual([
      "2026-12-28:head",
      "2026-12-29:middle",
      "2026-12-30:middle",
      "2026-12-31:middle",
      "2027-01-01:middle",
      "2027-01-02:middle",
      "2027-01-03:last",
      "2027-01-04:head",
      "2027-01-05:last",
    ]);
  });

  it("keeps separate start and end times", () => {
    const html = renderRange({
      from: new Date(2026, 11, 1, 9, 0),
      to: new Date(2026, 11, 15, 18, 30),
    });

    expect(html).toContain("2026-12-01 09:00");
    expect(html).toContain("2026-12-15 18:30");
    expect([...html.matchAll(/data-layout="single"/g)]).toHaveLength(2);
    expect(html).not.toContain('data-layout="range"');
  });

  it("gives the two month grids distinct label IDs", () => {
    const html = renderRange({ from: new Date(2026, 11, 1) });
    const ids = [
      ...html.matchAll(/role="grid"[^>]*aria-labelledby="([^"]+)"/g),
    ].map((match) => match[1]);

    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) {
      expect(html).toContain(`id="${id}"`);
    }
  });

  it("renders both months without footers when time is disabled", () => {
    const html = renderToStaticMarkup(
      <DatePicker
        mode="range"
        enableTime={false}
        value={{ from: new Date(2026, 11, 1) }}
      >
        <DatePickerCalendar />
      </DatePicker>
    );

    expect(html).toContain('data-columns="2"');
    expect(html).not.toContain("aviala-datepicker-footer-wrap");
  });
});

function readRangeContext(
  props: Omit<DatePickerRangeProps, "children" | "mode">
) {
  let context!: DatePickerContextValue;
  function Probe() {
    context = useDatePickerContext();
    return null;
  }
  renderToStaticMarkup(
    <DatePicker {...props} mode="range">
      <Probe />
    </DatePicker>
  );
  return context;
}

describe("DatePicker range endpoint time changes", () => {
  const value = {
    from: new Date(2026, 11, 1, 9, 0),
    to: new Date(2026, 11, 15, 18, 30),
  };

  it("changes only the start time from the left column", () => {
    const onValueChange = vi.fn();
    const context = readRangeContext({ value, onValueChange });
    context.setTimeValue({ hours: 10, minutes: 15 });

    expect(onValueChange).toHaveBeenCalledWith({
      from: new Date(2026, 11, 1, 10, 15),
      to: value.to,
    });
  });

  it("changes only the end time from the right column", () => {
    const onValueChange = vi.fn();
    const onTimeChange = vi.fn();
    const context = readRangeContext({ value, onValueChange, onTimeChange });
    context.setEndTimeValue({ hours: 20, minutes: 45 });

    expect(onValueChange).toHaveBeenCalledWith({
      from: value.from,
      to: new Date(2026, 11, 15, 20, 45),
    });
    expect(onTimeChange).toHaveBeenCalledWith({ hours: 20, minutes: 45 });
  });

  it("keeps explicit timeValue authoritative for both endpoints", () => {
    const onValueChange = vi.fn();
    const onTimeChange = vi.fn();
    const timeValue = { hours: 12, minutes: 0 };
    const context = readRangeContext({
      value,
      timeValue,
      onValueChange,
      onTimeChange,
    });

    expect(context.timeValue).toEqual(timeValue);
    expect(context.endTimeValue).toEqual(timeValue);
    context.setEndTimeValue({ hours: 13, minutes: 15 });
    expect(onValueChange).toHaveBeenCalledWith({
      from: new Date(2026, 11, 1, 13, 15),
      to: new Date(2026, 11, 15, 13, 15),
    });
    expect(onTimeChange).toHaveBeenCalledOnce();
  });

  it("applies each endpoint's time to a completed range", () => {
    const onValueChange = vi.fn();
    const context = readRangeContext({
      value: { from: value.from },
      onValueChange,
      defaultTimeValue: { hours: 17, minutes: 0 },
    });
    context.selectDate(new Date(2027, 0, 5));

    expect(onValueChange).toHaveBeenCalledWith({
      from: new Date(2026, 11, 1, 17, 0),
      to: new Date(2027, 0, 5, 17, 0),
    });
  });
});
