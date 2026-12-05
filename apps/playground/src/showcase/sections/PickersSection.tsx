import {
  GeneralSetting,
  TimeAndDateClock,
  TimeAndDateDate,
} from "@aviala-design/icons";
import {
  CascaderField,
  ColorPicker,
  ColorPickerContent,
  ColorPickerTrigger,
  DatePickerField,
  MultiSelect,
  Select,
  SelectContent,
  SelectItem,
  SelectItemGroup,
  SelectItemPeople,
  SelectSubItem,
  SelectSubMenu,
  SelectTrigger,
  TimePickerField,
  useTheme,
  type DateRange,
  type TimePickerValue,
} from "@aviala-design/spiral";
import { useState } from "react";
import {
  categoryCascaderOptions,
  regionCascaderOptions,
} from "../../cascader-demo-data";
import { SectionHeader } from "../SectionHeader";
import { ShowcaseCard } from "../ShowcaseCard";

const TEAM_OPTIONS = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "research", label: "Research" },
  { value: "readonly", label: "Read-only", disabled: true },
] as const;

export function PickersSection() {
  const { primaryColor } = useTheme();
  const [teams, setTeams] = useState<string[]>(["design"]);
  const [date, setDate] = useState<Date | undefined>(new Date(2026, 11, 12));
  const [range, setRange] = useState<DateRange>({
    from: new Date(2026, 11, 1),
    to: new Date(2026, 11, 15),
  });
  const [dateTime, setDateTime] = useState<Date | undefined>(
    new Date(2026, 11, 12, 14, 30)
  );
  const [time, setTime] = useState<TimePickerValue>({
    hours: 9,
    minutes: 30,
  });
  const [timeWithSeconds, setTimeWithSeconds] = useState<TimePickerValue>({
    hours: 16,
    minutes: 45,
    seconds: 20,
  });
  const [accent, setAccent] = useState(primaryColor);

  return (
    <div>
      <SectionHeader
        kicker="Selection"
        title="Pickers & Selects"
        description="Focused panels for choosing values, dates, times and colors — all built on the same overlay surface."
        meta="6 showcases"
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ShowcaseCard
          title="Select"
          description="Grouped options, nested menus and people rows."
          tag="UI SDK"
          className="lg:col-span-2"
          align="start"
        >
          <div className="grid w-full gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Grouped + submenu
              </span>
              <Select defaultValue="us">
                <SelectTrigger
                  placeholder="Country"
                  leftIcon={<GeneralSetting width={14} height={14} aria-hidden />}
                  className="w-full"
                />
                <SelectContent>
                  <SelectItemGroup label="Regions" showDivider>
                    <SelectItem value="us">United States</SelectItem>
                    <SelectItem value="uk">United Kingdom</SelectItem>
                    <SelectSubItem itemFunction="action">
                      More regions
                      <SelectSubMenu>
                        <SelectItemGroup>
                          <SelectItem value="ca">Canada</SelectItem>
                          <SelectItem value="au">Australia</SelectItem>
                          <SelectItem value="nz">New Zealand</SelectItem>
                        </SelectItemGroup>
                      </SelectSubMenu>
                    </SelectSubItem>
                  </SelectItemGroup>
                  <SelectItemGroup label="Other">
                    <SelectItem value="jp">Japan</SelectItem>
                    <SelectItem value="de">Germany</SelectItem>
                  </SelectItemGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                People
              </span>
              <Select defaultValue="alex">
                <SelectTrigger placeholder="Assign to" className="w-full" />
                <SelectContent>
                  <SelectItemGroup>
                    <SelectItemPeople
                      value="alex"
                      subtitle="Design lead"
                      itemFunction="radio"
                    >
                      Alex Chen
                    </SelectItemPeople>
                    <SelectItemPeople
                      value="sam"
                      subtitle="Frontend"
                      itemFunction="form-radio"
                    >
                      Sam Rivera
                    </SelectItemPeople>
                    <SelectItemPeople
                      value="jordan"
                      subtitle="Research"
                      itemFunction="action"
                    >
                      Jordan Lee
                    </SelectItemPeople>
                  </SelectItemGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Multi-select"
          description="Stacked tags with keyboard removal."
          tag="Interactive"
          align="start"
        >
          <div className="flex w-full flex-col gap-3">
            <MultiSelect
              options={TEAM_OPTIONS}
              value={teams}
              onValueChange={setTeams}
              placeholder="Select teams"
              aria-label="Teams"
              className="w-full"
            />
            <p className="text-[11px] text-muted-foreground">
              {teams.length} selected · use Backspace to remove the last tag
            </p>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Cascader"
          description="Path-aware columns for deep option trees."
          tag="UI SDK"
          align="start"
        >
          <div className="flex w-full flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Region
              </span>
              <CascaderField
                options={regionCascaderOptions}
                defaultValue={["cn", "gd", "sz", "ns"]}
                placeholder="Select region"
                leftIcon={
                  <GeneralSetting width={14} height={14} aria-hidden />
                }
                className="w-full"
              />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Category
              </span>
              <CascaderField
                options={categoryCascaderOptions}
                defaultValue={["digital", "phones", "flagship"]}
                placeholder="Select category"
                className="w-full"
              />
            </div>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Date picker"
          description="Single, range and date-time, with typed input."
          tag="Picker"
          className="lg:col-span-2"
          align="start"
        >
          <div className="grid w-full gap-5 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Single
              </span>
              <DatePickerField
                mode="single"
                value={date}
                onValueChange={setDate}
                leftIcon={<TimeAndDateDate width={14} height={14} aria-hidden />}
                className="w-full"
              />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Range
              </span>
              <DatePickerField
                mode="range"
                value={range}
                onValueChange={setRange}
                className="w-full"
              />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Date + time
              </span>
              <DatePickerField
                mode="single"
                enableTime
                value={dateTime}
                onValueChange={setDateTime}
                leftIcon={
                  <TimeAndDateClock width={14} height={14} aria-hidden />
                }
                className="w-full"
              />
            </div>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Time picker"
          description="Wheel selection with optional seconds."
          tag="Picker"
          align="start"
        >
          <div className="flex w-full flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                Hours & minutes
              </span>
              <TimePickerField
                value={time}
                onValueChange={setTime}
                leftIcon={
                  <TimeAndDateClock width={14} height={14} aria-hidden />
                }
                className="w-40"
              />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                With seconds
              </span>
              <TimePickerField
                showSeconds
                value={timeWithSeconds}
                onValueChange={setTimeWithSeconds}
                className="w-44"
              />
            </div>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Color picker"
          description="Area, sliders and inputs on a themed panel."
          tag="Picker"
          align="start"
        >
          <div className="flex w-full flex-col items-start gap-3">
            <ColorPicker value={accent} onChange={setAccent}>
              <ColorPickerTrigger className="w-full max-w-xs" />
              <ColorPickerContent />
            </ColorPicker>
            <p className="font-mono text-[11px] text-muted-foreground">
              {accent}
            </p>
          </div>
        </ShowcaseCard>
      </div>
    </div>
  );
}