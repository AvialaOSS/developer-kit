import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  DatePicker,
  DatePickerCalendar,
  DatePickerContent,
  DatePickerTrigger,
} from "./date-picker";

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
  });
});
