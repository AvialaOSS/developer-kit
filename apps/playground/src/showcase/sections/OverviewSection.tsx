import {
  GeneralNotification,
  GeneralSearch,
  GeneralSetting,
  GeneralVolumeMiddle,
  SymbolAdd,
  TimeAndDateDate,
  UsersUser,
} from "@aviala-design/icons";
import {
  Button,
  Checkbox,
  ColorPicker,
  ColorPickerContent,
  ColorPickerTrigger,
  DatePickerField,
  Select,
  SelectContent,
  SelectItem,
  SelectItemGroup,
  SelectTrigger,
  Slider,
  Switch,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  useTheme,
} from "@aviala-design/spiral";
import { useState } from "react";
import { ShowcaseCard } from "../ShowcaseCard";

const HERO_TOKENS = [
  "--primary",
  "--accent",
  "--secondary",
  "--destructive",
  "--foreground",
  "--muted",
  "--border",
  "--background",
] as const;

const TOOL_ACTIONS = [
  { label: "Settings", icon: <GeneralSetting width={15} height={15} aria-hidden /> },
  { label: "Search", icon: <GeneralSearch width={15} height={15} aria-hidden /> },
  {
    label: "Notifications",
    icon: <GeneralNotification width={15} height={15} aria-hidden />,
  },
  { label: "Members", icon: <UsersUser width={15} height={15} aria-hidden /> },
];

export function OverviewSection() {
  const { primaryColor } = useTheme();
  const [volume, setVolume] = useState([64]);
  const [livePreview, setLivePreview] = useState(true);
  const [syncTheme, setSyncTheme] = useState(true);
  const [date, setDate] = useState<Date | undefined>(new Date(2026, 11, 12));
  const [accent, setAccent] = useState(primaryColor);

  return (
    <div>
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card">
        <div aria-hidden className="studio-stage absolute inset-0 opacity-60" />
        <div className="relative flex flex-col gap-8 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-2.5 py-1 text-[11px] text-muted-foreground backdrop-blur-sm">
              <span aria-hidden className="size-1.5 rounded-full bg-primary" />
              Spiral v4 Studio
            </div>
            <h1 className="mt-4 max-w-xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              A quieter way to ship interfaces.
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Every Spiral component on the UI SDK core — themed by the real
              Aviala token system, crisp in light and dark, and ready to test.
            </p>
            <div className="mt-5 flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
              {[
                "28 demos",
                "6 categories",
                "Light / Dark",
                "Default · Mobile",
                "UI SDK core",
              ].map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-border bg-background/60 px-2.5 py-1 backdrop-blur-sm"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          <div className="shrink-0">
            <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Live token palette
            </p>
            <div className="flex items-center gap-1 rounded-xl border border-border bg-background/70 p-2 backdrop-blur-sm sm:gap-1.5">
              {HERO_TOKENS.map((token) => (
                <span
                  key={token}
                  title={token}
                  className="h-14 w-5 rounded-md border border-border/60 sm:h-16 sm:w-6"
                  style={{ background: `var(${token})` }}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-6">
        <ShowcaseCard
          title="Button"
          description="The primary action surface, in every weight."
          tag="UI SDK"
          className="md:col-span-4"
          stageClassName="min-h-[176px]"
        >
          <div className="flex w-full flex-col items-start gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button mode="primary">Create project</Button>
              <Button mode="second">Duplicate</Button>
              <Button mode="default">Preview</Button>
              <Button
                mode="noBackground"
                iconOnly
                aria-label="Add item"
                leftIcon={<SymbolAdd width={14} height={14} aria-hidden />}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                mode="noBackground"
                size="small"
                leftIcon={<GeneralSetting width={13} height={13} aria-hidden />}
              >
                Settings
              </Button>
              <Button mode="primary" loading>
                Saving
              </Button>
              <Button mode="default" allRound>
                Rounded
              </Button>
            </div>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Slider"
          description="Hover a thumb for the value tooltip."
          tag="Interactive"
          className="md:col-span-2"
        >
          <div className="w-full">
            <div className="mb-4 flex items-center justify-between">
              <GeneralVolumeMiddle
                width={16}
                height={16}
                aria-hidden
                className="text-muted-foreground"
              />
              <span className="font-mono text-[11px] text-muted-foreground">
                {volume[0]}%
              </span>
            </div>
            <Slider
              aria-label="Volume"
              value={volume}
              onValueChange={setVolume}
              showValueTooltip
              formatValueTooltip={(value) => `${value}%`}
              className="w-full"
            />
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Switch & Checkbox"
          description="Quiet toggles with clear state."
          tag="Stateful"
          className="md:col-span-2"
        >
          <div className="flex w-full flex-col gap-3">
            <div className="flex items-center justify-between gap-4 text-[13px]">
              <span>Live preview</span>
              <Switch
                checked={livePreview}
                onCheckedChange={setLivePreview}
                aria-label="Live preview"
              />
            </div>
            <div className="flex items-center justify-between gap-4 text-[13px]">
              <span>Sync theme</span>
              <Checkbox
                checked={syncTheme}
                onCheckedChange={(checked) => setSyncTheme(checked === true)}
                aria-label="Sync theme"
              />
            </div>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Select"
          description="Grouped options in a focused panel."
          tag="UI SDK"
          className="md:col-span-2"
        >
          <Select defaultValue="design">
            <SelectTrigger placeholder="Team" className="w-44" />
            <SelectContent>
              <SelectItemGroup label="Product">
                <SelectItem value="design">Design</SelectItem>
                <SelectItem value="engineering">Engineering</SelectItem>
                <SelectItem value="research">Research</SelectItem>
              </SelectItemGroup>
            </SelectContent>
          </Select>
        </ShowcaseCard>

        <ShowcaseCard
          title="Tooltip"
          description="Short, inverted hints on any control."
          tag="Overlay"
          className="md:col-span-2"
        >
          <div className="flex items-center gap-2">
            {TOOL_ACTIONS.map((action) => (
              <Tooltip key={action.label}>
                <TooltipTrigger asChild>
                  <Button
                    mode="default"
                    iconOnly
                    aria-label={action.label}
                    leftIcon={action.icon}
                  />
                </TooltipTrigger>
                <TooltipContent side="top">{action.label}</TooltipContent>
              </Tooltip>
            ))}
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Date picker"
          description="Calendar and time in one keyboard-friendly field."
          tag="Picker"
          className="md:col-span-4"
        >
          <div className="flex w-full flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Launch date
              </span>
              <span className="text-sm text-foreground">
                {date
                  ? date.toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Not scheduled"}
              </span>
            </div>
            <DatePickerField
              mode="single"
              value={date}
              onValueChange={setDate}
              className="w-full sm:w-64"
              leftIcon={<TimeAndDateDate width={14} height={14} aria-hidden />}
            />
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Color picker"
          description="Pick from a panel bound to the theme."
          tag="Picker"
          className="md:col-span-2"
        >
          <div className="flex flex-col items-center gap-3">
            <ColorPicker value={accent} onChange={setAccent}>
              <ColorPickerTrigger className="w-44" />
              <ColorPickerContent />
            </ColorPicker>
            <span className="font-mono text-[11px] text-muted-foreground">
              {accent}
            </span>
          </div>
        </ShowcaseCard>
      </div>
    </div>
  );
}