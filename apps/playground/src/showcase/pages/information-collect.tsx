import {
  DirectionArrowRight,
  GeneralSetting,
  TimeAndDateClock,
  TimeAndDateDate,
  UsersUser,
} from "@aviala-design/icons";
import {
  Badge,
  Button,
  CascaderField,
  Checkbox,
  CheckboxGroup,
  CheckboxInput,
  ColorPicker,
  ColorPickerContent,
  ColorPickerTrigger,
  DatePickerField,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupItem,
  Label,
  MultiSelect,
  NumberInput,
  RadioGroup,
  RadioInput,
  Rate,
  ScrollPicker,
  ScrollPickerColumn,
  Select,
  SelectContent,
  SelectItem,
  SelectItemGroup,
  SelectItemPeople,
  SelectSubItem,
  SelectSubMenu,
  SelectTrigger,
  Slider,
  Textarea,
  TimePickerField,
  Upload,
  useTheme,
  type DateRange,
  type TimePickerValue,
} from "@aviala-design/spiral";
import { FormField } from "@aviala-design/spiral/form";
import { useId, useState } from "react";
import {
  categoryCascaderOptions,
  regionCascaderOptions,
} from "../../cascader-demo-data";
import { FormValidationDemo } from "../../FormValidationDemo";
import { ShowcaseCard } from "../ShowcaseCard";
import { PageShell } from "./PageShell";

const KICKER = "信息采集 · Information collect";

const TEAM_OPTIONS = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "research", label: "Research" },
  { value: "readonly", label: "Read-only", disabled: true },
] as const;

const HOURS = Array.from({ length: 24 }, (_, index) =>
  String(index).padStart(2, "0")
);
const MINUTES = Array.from({ length: 60 }, (_, index) =>
  String(index).padStart(2, "0")
);
const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

function CascaderPage() {
  const [region, setRegion] = useState<string[]>(["cn", "gd", "sz", "ns"]);
  const [category, setCategory] = useState<string[]>([
    "digital",
    "phones",
    "flagship",
  ]);

  return (
    <PageShell
      kicker={KICKER}
      name="Cascader"
      zh="级联选择"
      description="Path-aware columns for deep option trees, with search and field triggers."
      uiSdk
    >
      <ShowcaseCard
        title="Region tree"
        description="Four levels, mixed English and Chinese labels."
        align="start"
      >
        <div className="studio-picker-stack">
          <div className="studio-field">
            <span className="studio-kicker">Region</span>
            <CascaderField
              options={regionCascaderOptions}
              value={region}
              onValueChange={setRegion}
              placeholder="Select region"
              leftIcon={<GeneralSetting width={14} height={14} aria-hidden />}
              className="studio-fill"
            />
          </div>
          <p className="studio-note">Selected path: {region.join(" / ")}</p>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Category tree"
        description="Many siblings per level, with change-on-select."
        align="start"
      >
        <div className="studio-picker-stack">
          <div className="studio-field">
            <span className="studio-kicker">Category</span>
            <CascaderField
              options={categoryCascaderOptions}
              value={category}
              onValueChange={setCategory}
              placeholder="Select category"
              changeOnSelect
              className="studio-fill"
            />
          </div>
          <p className="studio-note">Selected path: {category.join(" / ")}</p>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function CheckboxPage() {
  const id = useId();

  return (
    <PageShell
      kicker={KICKER}
      name="Checkbox"
      zh="复选框"
      description="Binary and mixed states, round and huge variants, and full checkbox rows."
      uiSdk
    >
      <ShowcaseCard
        title="States"
        description="Checked, unchecked, mixed, round, huge and disabled."
      >
        <div className="studio-choice-grid">
          <div className="studio-choice">
            <Checkbox id={`${id}-cb-default`} defaultChecked />
            <Label htmlFor={`${id}-cb-default`}>Checked</Label>
          </div>
          <div className="studio-choice">
            <Checkbox id={`${id}-cb-empty`} />
            <Label htmlFor={`${id}-cb-empty`}>Unchecked</Label>
          </div>
          <div className="studio-choice">
            <Checkbox id={`${id}-cb-mixed`} defaultChecked="indeterminate" />
            <Label htmlFor={`${id}-cb-mixed`}>Mixed</Label>
          </div>
          <div className="studio-choice">
            <Checkbox id={`${id}-cb-round`} round defaultChecked />
            <Label htmlFor={`${id}-cb-round`}>Round</Label>
          </div>
          <div className="studio-choice">
            <Checkbox id={`${id}-cb-huge`} size="huge" defaultChecked />
            <Label htmlFor={`${id}-cb-huge`}>Huge</Label>
          </div>
          <div className="studio-choice">
            <Checkbox id={`${id}-cb-disabled`} disabled defaultChecked />
            <Label htmlFor={`${id}-cb-disabled`}>Disabled</Label>
          </div>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Groups & rows"
        description="Vertical groups plus icon-led checkbox rows."
        align="start"
      >
        <div className="studio-stack studio-fill">
          <CheckboxGroup defaultValue={["activity"]} className="studio-choice-grid">
            <div className="studio-choice">
              <Checkbox id={`${id}-grp-activity`} value="activity" />
              <Label htmlFor={`${id}-grp-activity`}>Activity</Label>
            </div>
            <div className="studio-choice">
              <Checkbox id={`${id}-grp-email`} value="email" />
              <Label htmlFor={`${id}-grp-email`}>Email</Label>
            </div>
          </CheckboxGroup>
          <CheckboxInput
            id={`${id}-row-design`}
            title="Design updates"
            description="Weekly notes from the design team"
            icon={<GeneralSetting aria-hidden />}
            defaultChecked
          />
          <CheckboxInput
            id={`${id}-row-people`}
            title="New members"
            description="When someone joins the workspace"
            icon={<UsersUser aria-hidden />}
          />
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function ColorPickerPage() {
  const { primaryColor } = useTheme();
  const [accent, setAccent] = useState(primaryColor);

  return (
    <PageShell
      kicker={KICKER}
      name="ColorPicker"
      zh="颜色选择"
      description="Area, sliders and inputs on a themed panel that stays in sync with the palette."
      uiSdk
    >
      <ShowcaseCard
        title="Themed panel"
        description="Pick a color and watch the value update live."
      >
        <div className="studio-color-demo studio-color-demo--centered">
          <ColorPicker value={accent} onChange={setAccent}>
            <ColorPickerTrigger className="studio-color-trigger" />
            <ColorPickerContent />
          </ColorPicker>
          <p className="studio-color-value">{accent}</p>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Fluid trigger"
        description="A full-width trigger for form rows and settings."
      >
        <div className="studio-color-demo">
          <ColorPicker defaultValue={primaryColor}>
            <ColorPickerTrigger className="studio-color-trigger--fluid" />
            <ColorPickerContent />
          </ColorPicker>
          <p className="studio-note">
            Trigger inherits the input focus ring and size tokens.
          </p>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function DatePickerPage() {
  const [date, setDate] = useState<Date | undefined>(new Date(2026, 11, 12));
  const [range, setRange] = useState<DateRange>({
    from: new Date(2026, 11, 1),
    to: new Date(2026, 11, 15),
  });
  const [dateTime, setDateTime] = useState<Date | undefined>(
    new Date(2026, 11, 12, 14, 30)
  );

  return (
    <PageShell
      kicker={KICKER}
      name="DatePicker"
      zh="日期选择"
      description="Single dates, ranges and date-time values with a typed field."
      uiSdk
    >
      <ShowcaseCard
        title="Modes"
        description="Single, range and date + time."
        span="full"
        align="start"
      >
        <div className="studio-picker-grid">
          <div className="studio-field">
            <span className="studio-kicker">Single</span>
            <DatePickerField
              mode="single"
              value={date}
              onValueChange={setDate}
              leftIcon={<TimeAndDateDate width={14} height={14} aria-hidden />}
              className="studio-fill"
            />
          </div>
          <div className="studio-field">
            <span className="studio-kicker">Range</span>
            <DatePickerField
              mode="range"
              value={range}
              onValueChange={setRange}
              className="studio-fill"
            />
          </div>
          <div className="studio-field">
            <span className="studio-kicker">Date + time</span>
            <DatePickerField
              mode="single"
              enableTime
              value={dateTime}
              onValueChange={setDateTime}
              leftIcon={<TimeAndDateClock width={14} height={14} aria-hidden />}
              className="studio-fill"
            />
          </div>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Field states"
        description="Sizes, disabled and error states share the input shell."
        align="start"
      >
        <div className="studio-picker-stack">
          <DatePickerField
            mode="single"
            size="big"
            placeholder="Big field"
            className="studio-fill"
          />
          <DatePickerField
            mode="single"
            disabled
            placeholder="Disabled field"
            className="studio-fill"
          />
          <DatePickerField
            mode="single"
            error
            placeholder="Error field"
            className="studio-fill"
          />
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function FormFieldPage() {
  const id = useId();

  return (
    <PageShell
      kicker={KICKER}
      name="FormField"
      zh="表单字段"
      description="Label, description and error plumbing shared by every Spiral control — here with react-hook-form + zod."
    >
      <ShowcaseCard
        title="Field anatomy"
        description="Label, description and a control with a shared focus language."
        align="start"
      >
        <div className="studio-stack studio-fill">
          <FormField
            label="Email"
            htmlFor={`${id}-email`}
            description="We never share your email."
          >
            <Input
              id={`${id}-email`}
              type="email"
              placeholder="you@example.com"
              leftIcon={<GeneralSetting width={14} height={14} aria-hidden />}
            />
          </FormField>
          <FormField
            label="Plan"
            htmlFor={`${id}-plan`}
            description="You can change this later."
          >
            <Select defaultValue="pro">
              <SelectTrigger
                id={`${id}-plan`}
                placeholder="Choose a plan"
                className="studio-fill"
              />
              <SelectContent>
                <SelectItemGroup>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="pro">Pro</SelectItem>
                  <SelectItem value="team">Team</SelectItem>
                </SelectItemGroup>
              </SelectContent>
            </Select>
          </FormField>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Validation flow"
        description="FormField + react-hook-form + zod, wired to Spiral inputs."
        span="full"
        align="start"
      >
        <div className="studio-form-demo-shell">
          <FormValidationDemo />
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function InputPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Input"
      zh="输入框"
      description="Text entry with slots, badges and the shared focus ring."
      uiSdk
    >
      <ShowcaseCard
        title="Sizes & slots"
        description="Regular and big sizes with leading, trailing and badge slots."
      >
        <div className="studio-stack studio-fill">
          <Input
            placeholder="Regular input"
            leftIcon={<GeneralSetting width={14} height={14} aria-hidden />}
          />
          <Input
            size="big"
            placeholder="Big input"
            rightIcon={<DirectionArrowRight width={14} height={14} aria-hidden />}
          />
          <Input
            placeholder="With badge"
            leftBadge="New"
            rightBadge={<Badge style="success">Live</Badge>}
          />
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="States"
        description="Filled, rounded, error and disabled."
      >
        <div className="studio-stack studio-fill">
          <Input defaultValue="Filled value" />
          <Input defaultValue="Rounded" allRound />
          <Input defaultValue="Invalid" error />
          <Input defaultValue="Disabled" disabled />
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function NumberInputPage() {
  const [quantity, setQuantity] = useState<number | null>(3);
  const [price, setPrice] = useState<number | null>(19.99);

  return (
    <PageShell
      kicker={KICKER}
      name="NumberInput"
      zh="数字输入"
      description="Stepped numeric entry with min/max clamping, badges and a monospaced style."
      uiSdk
    >
      <ShowcaseCard
        title="Steppers"
        description="Use the arrows, the wheel or the keyboard to change the value."
      >
        <div className="studio-stack studio-fill">
          <div className="studio-field">
            <span className="studio-kicker">Quantity</span>
            <NumberInput
              value={quantity ?? ""}
              onValueChange={setQuantity}
              min={1}
              max={12}
              step={1}
              leftIcon={<GeneralSetting width={14} height={14} aria-hidden />}
            />
          </div>
          <div className="studio-field">
            <span className="studio-kicker">Price</span>
            <NumberInput
              value={price ?? ""}
              onValueChange={setPrice}
              min={0}
              max={999}
              step={0.5}
              inputStyle="monospaced"
              rightBadge="USD"
            />
          </div>
          <p className="studio-note">
            Quantity {quantity ?? "—"} · Price {price ?? "—"}
          </p>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Styles & states"
        description="Without controls, big and disabled."
      >
        <div className="studio-stack studio-fill">
          <NumberInput defaultValue={7} showControls={false} />
          <NumberInput defaultValue={42} size="big" />
          <NumberInput defaultValue={3} disabled />
          <NumberInput defaultValue={-4} error />
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function RadioGroupPage() {
  const id = useId();

  return (
    <PageShell
      kicker={KICKER}
      name="RadioGroup"
      zh="单选组"
      description="One choice from a set, as standard rows or selectable cards."
      uiSdk
    >
      <ShowcaseCard
        title="Standard rows"
        description="Vertical radio rows with title and description."
        align="start"
      >
        <RadioGroup
          defaultValue="pro"
          direction="vertical"
          className="studio-fill"
        >
          <RadioInput
            value="free"
            id={`${id}-plan-free`}
            title="Free"
            description="Basic components"
          />
          <RadioInput
            value="pro"
            id={`${id}-plan-pro`}
            title="Pro"
            description="Everything in Spiral"
          />
          <RadioInput
            value="team"
            id={`${id}-plan-team`}
            title="Team"
            description="Shared libraries and review"
          />
        </RadioGroup>
      </ShowcaseCard>

      <ShowcaseCard
        title="Cards"
        description="The same radio group rendered as cards."
        align="start"
      >
        <RadioGroup defaultValue="yearly" direction="vertical">
          <RadioInput
            value="monthly"
            id={`${id}-plan-monthly`}
            title="Monthly"
            description="Pay as you go"
            variant="card"
            icon={<TimeAndDateDate aria-hidden />}
          />
          <RadioInput
            value="yearly"
            id={`${id}-plan-yearly`}
            title="Yearly"
            description="Save 20%"
            variant="card"
            icon={<DirectionArrowRight aria-hidden />}
          />
        </RadioGroup>
      </ShowcaseCard>
    </PageShell>
  );
}

function ScrollPickerPage() {
  const [hour, setHour] = useState("09");
  const [minute, setMinute] = useState("30");
  const [size, setSize] = useState<(typeof SIZES)[number]>("M");

  return (
    <PageShell
      kicker={KICKER}
      name="ScrollPicker"
      zh="滚轮选择"
      description="Looping wheel columns with sticky snapping and keyboard support."
      uiSdk
    >
      <ShowcaseCard
        title="Time wheel"
        description="Two looping columns. Scroll or use arrow keys."
      >
        <div className="studio-scroll-picker-shell">
          <ScrollPicker>
            <ScrollPickerColumn
              aria-label="Hours"
              values={HOURS}
              value={hour}
              onChange={setHour}
            />
            <ScrollPickerColumn
              aria-label="Minutes"
              values={MINUTES}
              value={minute}
              onChange={setMinute}
            />
          </ScrollPicker>
          <p className="studio-mono">
            {hour}:{minute}
          </p>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Non-looping column"
        description="loop={false} keeps the list bounded."
      >
        <div className="studio-scroll-picker-shell">
          <ScrollPicker>
            <ScrollPickerColumn
              aria-label="Size"
              values={SIZES}
              value={size}
              onChange={setSize}
              loop={false}
            />
          </ScrollPicker>
          <p className="studio-mono">Size {size}</p>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function SelectPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Select"
      zh="选择器"
      description="Grouped options, nested submenus and people rows in one focused panel."
      uiSdk
    >
      <ShowcaseCard
        title="Grouped + submenu"
        description="Sections, dividers and a nested flyout."
        span="full"
        align="start"
      >
        <div className="studio-picker-grid">
          <div className="studio-field">
            <span className="studio-kicker">Country</span>
            <Select defaultValue="us">
              <SelectTrigger
                placeholder="Country"
                leftIcon={<GeneralSetting width={14} height={14} aria-hidden />}
                className="studio-fill"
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

          <div className="studio-field">
            <span className="studio-kicker">People</span>
            <Select defaultValue="alex">
              <SelectTrigger placeholder="Assign to" className="studio-fill" />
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
        title="Sizes & states"
        description="Regular, big, disabled and error triggers."
        align="start"
      >
        <div className="studio-picker-stack">
          <Select defaultValue="design">
            <SelectTrigger size="regular" className="studio-fill" />
            <SelectContent>
              <SelectItemGroup>
                <SelectItem value="design">Design</SelectItem>
                <SelectItem value="engineering">Engineering</SelectItem>
              </SelectItemGroup>
            </SelectContent>
          </Select>
          <Select>
            <SelectTrigger size="big" placeholder="Big trigger" className="studio-fill" />
            <SelectContent>
              <SelectItemGroup>
                <SelectItem value="one">One</SelectItem>
                <SelectItem value="two">Two</SelectItem>
              </SelectItemGroup>
            </SelectContent>
          </Select>
          <Select disabled>
            <SelectTrigger placeholder="Disabled" className="studio-fill" />
          </Select>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function MultiSelectPage() {
  const [teams, setTeams] = useState<string[]>(["design", "research"]);

  return (
    <PageShell
      kicker={KICKER}
      name="MultiSelect"
      zh="多选"
      description="Stacked tags with keyboard removal and a popover that stays open."
      uiSdk
    >
      <ShowcaseCard
        title="Team picker"
        description="Pick several teams; Backspace removes the last tag."
        align="start"
      >
        <div className="studio-picker-stack">
          <MultiSelect
            options={TEAM_OPTIONS}
            value={teams}
            onValueChange={setTeams}
            placeholder="Select teams"
            aria-label="Teams"
            className="studio-fill"
          />
          <p className="studio-note">
            {teams.length} selected · {teams.join(", ") || "none"}
          </p>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Sizes & states"
        description="Big, rounded and error variants."
        align="start"
      >
        <div className="studio-picker-stack">
          <MultiSelect
            options={TEAM_OPTIONS}
            defaultValue={["design"]}
            size="big"
            placeholder="Big multi-select"
            className="studio-fill"
          />
          <MultiSelect
            options={TEAM_OPTIONS}
            defaultValue={["engineering"]}
            allRound
            placeholder="Rounded"
            className="studio-fill"
          />
          <MultiSelect
            options={TEAM_OPTIONS}
            error
            placeholder="Error"
            className="studio-fill"
          />
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function RatePage() {
  const [stars, setStars] = useState(3);
  const [half, setHalf] = useState(3.5);
  const [likes, setLikes] = useState(2);

  return (
    <PageShell
      kicker={KICKER}
      name="Rate"
      zh="评分"
      description="Star and like ratings with hover previews, half steps and keyboard control."
      uiSdk
    >
      <ShowcaseCard
        title="Stars"
        description="Click or use arrow keys. Click the same value again to clear."
      >
        <div className="studio-rate-stack">
          <div className="studio-field">
            <span className="studio-kicker">Default · {stars} / 5</span>
            <Rate value={stars} onValueChange={setStars} />
          </div>
          <div className="studio-field">
            <span className="studio-kicker">Half steps · {half} / 5</span>
            <Rate value={half} onValueChange={setHalf} allowHalf />
          </div>
          <div className="studio-field">
            <span className="studio-kicker">Small</span>
            <Rate defaultValue={4} size="small" readOnly />
          </div>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Like & read-only"
        description="A like-based scale and a larger read-only rating."
      >
        <div className="studio-rate-stack">
          <div className="studio-field">
            <span className="studio-kicker">Likes · {likes} / 5</span>
            <Rate
              type="like"
              value={likes}
              onValueChange={setLikes}
              allowClear={false}
            />
          </div>
          <div className="studio-field">
            <span className="studio-kicker">Big · read-only</span>
            <Rate defaultValue={4} size="big" readOnly />
          </div>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function InputGroupPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="InputGroup"
      zh="输入组"
      description="Prefix and suffix addons that keep the input shell intact."
    >
      <ShowcaseCard
        title="Addons"
        description="Currency, domain and unit prefixes."
      >
        <div className="studio-stack studio-fill">
          <InputGroup>
            <InputGroupAddon>$</InputGroupAddon>
            <Input
              type="number"
              placeholder="0.00"
              className="studio-input-grow"
            />
          </InputGroup>
          <InputGroup>
            <Input placeholder="workspace" className="studio-input-grow" />
            <InputGroupAddon>.spiral.app</InputGroupAddon>
          </InputGroup>
          <InputGroup>
            <InputGroupAddon>
              <GeneralSetting width={14} height={14} aria-hidden />
            </InputGroupAddon>
            <Input placeholder="Search settings" className="studio-input-grow" />
            <InputGroupAddon>⌘K</InputGroupAddon>
          </InputGroup>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Vertical group"
        description="A stacked group for compact forms."
      >
        <div className="studio-stack studio-fill">
          <InputGroup orientation="vertical">
            <InputGroupItem>
              <Input placeholder="First line" className="studio-input-grow" />
            </InputGroupItem>
            <InputGroupItem>
              <Input placeholder="Second line" className="studio-input-grow" />
            </InputGroupItem>
          </InputGroup>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function SliderPage() {
  const [single, setSingle] = useState([68]);
  const [range, setRange] = useState([28, 72]);
  const [big, setBig] = useState([42]);
  const [vertical, setVertical] = useState([70]);

  return (
    <PageShell
      kicker={KICKER}
      name="Slider"
      zh="滑块"
      description="Single, range, large and vertical tracks with value tooltips."
      uiSdk
    >
      <ShowcaseCard
        title="Horizontal tracks"
        description="Hover a thumb for the value tooltip."
        align="start"
      >
        <div className="studio-slider-column studio-fill">
          <div className="studio-demo-row">
            <div className="studio-demo-row__head">
              <span className="studio-kicker">Single</span>
              <span className="studio-mono">{single[0]}%</span>
            </div>
            <Slider
              aria-label="Single value"
              value={single}
              onValueChange={setSingle}
              showValueTooltip
              formatValueTooltip={(value) => `${value}%`}
              className="studio-fill"
            />
          </div>
          <div className="studio-demo-row">
            <div className="studio-demo-row__head">
              <span className="studio-kicker">Range</span>
              <span className="studio-mono">
                {range[0]}–{range[1]}%
              </span>
            </div>
            <Slider
              aria-label="Range value"
              type="range"
              value={range}
              onValueChange={setRange}
              minStepsBetweenThumbs={2}
              showValueTooltip
              formatValueTooltip={(value) => `${value}%`}
              className="studio-fill"
            />
          </div>
          <div className="studio-demo-row">
            <div className="studio-demo-row__head">
              <span className="studio-kicker">Big</span>
              <span className="studio-mono">{big[0]}%</span>
            </div>
            <Slider
              aria-label="Big slider"
              size="big"
              value={big}
              onValueChange={setBig}
              className="studio-fill"
            />
          </div>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Vertical"
        description="The same track rotated for volume-style controls."
      >
        <div className="studio-slider-vertical">
          <span className="studio-kicker">Vertical</span>
          <div className="studio-slider-vertical__track">
            <Slider
              aria-label="Vertical value"
              orientation="vertical"
              value={vertical}
              onValueChange={setVertical}
              style={{ height: 160 }}
            />
          </div>
          <span className="studio-mono">{vertical[0]}</span>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function TextareaPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Textarea"
      zh="多行输入"
      description="Multi-line text with an optional character controller and resize handle."
    >
      <ShowcaseCard
        title="Sizes"
        description="Regular and big textareas."
      >
        <div className="studio-stack studio-fill">
          <Textarea placeholder="Write a short note" rows={3} />
          <Textarea size="big" placeholder="Big textarea" rows={4} />
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Controller & states"
        description="Character counter, error and disabled."
      >
        <div className="studio-stack studio-fill">
          <Textarea
            rows={3}
            maxLength={120}
            placeholder="120 characters max"
          />
          <Textarea rows={2} error defaultValue="Invalid copy" />
          <Textarea rows={2} disabled defaultValue="Disabled copy" />
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function TimePickerPage() {
  const [time, setTime] = useState<TimePickerValue>({
    hours: 9,
    minutes: 30,
  });
  const [withSeconds, setWithSeconds] = useState<TimePickerValue>({
    hours: 16,
    minutes: 45,
    seconds: 20,
  });

  return (
    <PageShell
      kicker={KICKER}
      name="TimePicker"
      zh="时间选择"
      description="Wheel selection with optional seconds and a typed field."
      uiSdk
    >
      <ShowcaseCard
        title="Hours & minutes"
        description="Scroll the wheels or open the panel."
        align="start"
      >
        <div className="studio-picker-stack">
          <TimePickerField
            value={time}
            onValueChange={setTime}
            leftIcon={<TimeAndDateClock width={14} height={14} aria-hidden />}
            className="studio-time-trigger-sm"
          />
          <p className="studio-mono">
            {time.hours}:{String(time.minutes).padStart(2, "0")}
          </p>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="With seconds"
        description="Three columns, including seconds."
        align="start"
      >
        <div className="studio-picker-stack">
          <TimePickerField
            showSeconds
            value={withSeconds}
            onValueChange={setWithSeconds}
            className="studio-time-trigger-md"
          />
          <p className="studio-mono">
            {withSeconds.hours}:{String(withSeconds.minutes).padStart(2, "0")}:
            {String(withSeconds.seconds ?? 0).padStart(2, "0")}
          </p>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function UploadPage() {
  const [files, setFiles] = useState<string[]>([]);

  return (
    <PageShell
      kicker={KICKER}
      name="Upload"
      zh="上传"
      description="Button-style and large drop-zone uploads sharing one input contract."
    >
      <ShowcaseCard
        title="Default & large"
        description="Pick files with the button or drag them onto the large zone."
        span="full"
        align="start"
      >
        <div className="studio-upload-grid">
          <Upload
            accept="image/*"
            multiple
            onChange={(list) =>
              setFiles(
                list
                  ? Array.from(list).map((file) => file.name)
                  : []
              )
            }
          />
          <Upload
            style="large"
            accept="image/*"
            multiple
            title="Drop files here"
            description="PNG, JPG or SVG up to 10 MB"
            onChange={(list) =>
              setFiles(
                list
                  ? Array.from(list).map((file) => file.name)
                  : []
              )
            }
          />
        </div>
        <p className="studio-note">
          {files.length > 0 ? files.join(" · ") : "No files selected yet."}
        </p>
      </ShowcaseCard>

      <ShowcaseCard
        title="Disabled"
        description="Uploads inherit the disabled surface and skip the picker."
      >
        <div className="studio-upload-grid">
          <Upload disabled label="Upload disabled" />
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

export {
  CascaderPage,
  CheckboxPage,
  ColorPickerPage,
  DatePickerPage,
  FormFieldPage,
  InputPage,
  InputGroupPage,
  MultiSelectPage,
  NumberInputPage,
  RadioGroupPage,
  RatePage,
  ScrollPickerPage,
  SelectPage,
  SliderPage,
  TextareaPage,
  TimePickerPage,
  UploadPage,
};