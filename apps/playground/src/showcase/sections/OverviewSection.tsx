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
  {
    label: "Settings",
    icon: <GeneralSetting width={15} height={15} aria-hidden />,
  },
  {
    label: "Search",
    icon: <GeneralSearch width={15} height={15} aria-hidden />,
  },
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
      <section className="studio-hero">
        <div aria-hidden className="studio-stage studio-hero__wash" />
        <div className="studio-hero__body">
          <div className="studio-hero__copy">
            <div className="studio-hero__badge">
              <span aria-hidden className="studio-hero__badge-dot" />
              Spiral v4 Studio
            </div>
            <h1 className="studio-hero__title">
              A quieter way to ship interfaces.
            </h1>
            <p className="studio-hero__desc">
              Every Spiral component on the UI SDK core — themed by the real
              Aviala token system, crisp in light and dark, and ready to test.
            </p>
            <div className="studio-hero__chips">
              {[
                "48 component pages",
                "6 categories",
                "Light / Dark",
                "Default · Mobile",
                "UI SDK core",
              ].map((chip) => (
                <span key={chip} className="studio-chip">
                  {chip}
                </span>
              ))}
            </div>
          </div>

          <div className="studio-hero__palette">
            <p className="studio-kicker studio-hero__palette-label">
              Live token palette
            </p>
            <div className="studio-palette">
              {HERO_TOKENS.map((token) => (
                <span
                  key={token}
                  title={token}
                  className="studio-palette__swatch"
                  style={{ background: `var(${token})` }}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="studio-grid--overview">
        <ShowcaseCard
          title="Button"
          description="The primary action surface, in every weight."
          tag="UI SDK"
          span={4}
          tall
        >
          <div className="studio-stack studio-fill">
            <div className="studio-row">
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
            <div className="studio-row">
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
          span={2}
        >
          <div className="studio-slider-card">
            <div className="studio-volume-head">
              <GeneralVolumeMiddle
                width={16}
                height={16}
                aria-hidden
                className="studio-muted"
              />
              <span className="studio-slider-value">{volume[0]}%</span>
            </div>
            <Slider
              aria-label="Volume"
              value={volume}
              onValueChange={setVolume}
              showValueTooltip
              formatValueTooltip={(value) => `${value}%`}
              className="studio-fill"
            />
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Switch & Checkbox"
          description="Quiet toggles with clear state."
          tag="Stateful"
          span={2}
        >
          <div className="studio-switch-list">
            <div className="studio-switch-row">
              <span>Live preview</span>
              <Switch
                checked={livePreview}
                onCheckedChange={setLivePreview}
                aria-label="Live preview"
              />
            </div>
            <div className="studio-switch-row">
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
          span={2}
        >
          <Select defaultValue="design">
            <SelectTrigger
              placeholder="Team"
              className="studio-select-trigger"
            />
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
          span={2}
        >
          <div className="studio-row">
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
          span={4}
        >
          <div className="studio-launch studio-fill">
            <div className="studio-stack studio-stack--tight">
              <span className="studio-kicker">Launch date</span>
              <span className="studio-launch__value">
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
              className="studio-launch__picker"
              leftIcon={<TimeAndDateDate width={14} height={14} aria-hidden />}
            />
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Color picker"
          description="Pick from a panel bound to the theme."
          tag="Picker"
          span={2}
        >
          <div className="studio-color-demo studio-color-demo--centered">
            <ColorPicker value={accent} onChange={setAccent}>
              <ColorPickerTrigger className="studio-color-trigger" />
              <ColorPickerContent />
            </ColorPicker>
            <span className="studio-color-value">{accent}</span>
          </div>
        </ShowcaseCard>
      </div>
    </div>
  );
}
