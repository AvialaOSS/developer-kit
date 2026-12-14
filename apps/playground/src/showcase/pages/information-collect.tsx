import {
  DirectionArrowRight,
  GeneralSetting,
  UsersUser,
} from "@aviala-design/icons";
import {
  Badge,
  Button,
  Cascader,
  CascaderColumn,
  CascaderContent,
  CascaderField,
  CascaderItem,
  CascaderItemGroup,
  CascaderMenu,
  CascaderTrigger,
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
  SelectFooter,
  SelectHeader,
  SelectItem,
  SelectItemGroup,
  SelectItemPeople,
  SelectSearch,
  SelectSubItem,
  SelectSubMenu,
  SelectTrigger,
  Slider,
  Textarea,
  TimePickerField,
  Typography,
  Upload,
  UploadList,
  UploadListItem,
  useTheme,
  type DateRange,
  type CascaderAppearance,
  type SelectAppearance,
  type UploadListItemStatus,
  type UploadListVariant,
} from "@aviala-design/spiral";
import { FormField } from "@aviala-design/spiral/form";
import { useEffect, useId, useState } from "react";
import {
  categoryCascaderOptions,
  regionCascaderOptions,
} from "../../cascader-demo-data";
import { FormValidationDemo } from "../../FormValidationDemo";
import { VariantMatrix } from "../VariantMatrix";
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

type FormSize = "regular" | "big";

const APPEARANCES = ["default", "outline", "no-background"] as const;

/* ---------- shared samples ---------- */

function TeamSelectSample({
  size = "regular",
  appearance = "default",
  allRound,
  error,
  disabled,
  valueText = "Design",
}: {
  size?: FormSize;
  appearance?: SelectAppearance;
  allRound?: boolean;
  error?: boolean;
  disabled?: boolean;
  valueText?: string;
}) {
  return (
    <Select defaultValue="design" disabled={disabled}>
      <SelectTrigger
        size={size}
        appearance={appearance}
        allRound={allRound}
        error={error}
        placeholder="Select team"
        valueText={valueText}
        className="studio-matrix__full"
      />
      <SelectContent>
        <SelectItemGroup>
          <SelectItem value="design">Design</SelectItem>
          <SelectItem value="engineering">Engineering</SelectItem>
          <SelectItem value="research">Research</SelectItem>
        </SelectItemGroup>
      </SelectContent>
    </Select>
  );
}

const WORKSPACE_ACTIONS = [
  { value: "rename", label: "Rename workspace" },
  { value: "duplicate", label: "Duplicate workspace" },
  { value: "members", label: "Manage members" },
  { value: "tokens", label: "Sync design tokens" },
  { value: "export", label: "Export JSON" },
  { value: "archive", label: "Archive workspace" },
] as const;

function SlotsAndDangerousSelectSample() {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = WORKSPACE_ACTIONS.filter((item) =>
    item.label.toLowerCase().includes(normalized)
  );
  const showDelete = "delete workspace".includes(normalized);

  return (
    <Select defaultValue="rename">
      <SelectTrigger
        placeholder="Workspace actions"
        valueText="Rename workspace"
        className="studio-matrix__full"
      />
      <SelectContent>
        <SelectHeader>
          <SelectSearch
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter actions..."
          />
        </SelectHeader>
        <SelectItemGroup label="Workspace">
          {filtered.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
              itemFunction="action"
            >
              {item.label}
            </SelectItem>
          ))}
          {showDelete ? (
            <SelectItem
              value="delete"
              itemFunction="action"
              variant="dangerous"
            >
              Delete workspace
            </SelectItem>
          ) : null}
        </SelectItemGroup>
        <SelectFooter>
          <Typography level="caption">
            Pinned footer · {filtered.length + (showDelete ? 1 : 0)} actions
          </Typography>
        </SelectFooter>
      </SelectContent>
    </Select>
  );
}

function RichSelectSample() {
  return (
    <Select defaultValue="us">
      <SelectTrigger
        placeholder="Country"
        valueText="United States"
        leftIcon={<GeneralSetting width={14} height={14} aria-hidden />}
        className="studio-matrix__full"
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
  );
}

function PeopleSelectSample() {
  return (
    <Select defaultValue="alex">
      <SelectTrigger
        placeholder="Assign to"
        valueText="Alex Chen"
        className="studio-matrix__full"
      />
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
  );
}

function TitleSelectSample() {
  return (
    <Select defaultValue="design">
      <SelectTrigger
        placeholder="Section"
        valueText="Design"
        className="studio-matrix__full"
      />
      <SelectContent>
        <SelectItemGroup label="Teams">
          <SelectItem
            value="design"
            layout="title"
            showLeftIcon
            leftIcon={<GeneralSetting aria-hidden />}
          >
            Design
          </SelectItem>
          <SelectItem
            value="engineering"
            layout="title"
            showLeftIcon
            leftIcon={<GeneralSetting aria-hidden />}
          >
            Engineering
          </SelectItem>
        </SelectItemGroup>
      </SelectContent>
    </Select>
  );
}

function RegionCascaderSample({
  size = "regular",
  appearance = "default",
  allRound,
  error,
  disabled,
  changeOnSelect,
}: {
  size?: FormSize;
  appearance?: CascaderAppearance;
  allRound?: boolean;
  error?: boolean;
  disabled?: boolean;
  changeOnSelect?: boolean;
}) {
  return (
    <CascaderField
      options={regionCascaderOptions}
      defaultValue={["cn", "gd", "sz", "ns"]}
      size={size}
      appearance={appearance}
      allRound={allRound}
      error={error}
      disabled={disabled}
      changeOnSelect={changeOnSelect}
      placeholder="Select region"
      className="studio-matrix__full"
    />
  );
}

const ASSIGNEE_MEMBERS = [
  { value: "alex", label: "Alex Chen", subtitle: "Design lead" },
  { value: "sam", label: "Sam Rivera", subtitle: "Frontend" },
  {
    value: "jordan",
    label: "Jordan Lee",
    subtitle: "Research · unavailable",
    disabled: true,
  },
];

const ASSIGNEE_CASCADER_OPTIONS = [
  { value: "design", label: "Design", children: ASSIGNEE_MEMBERS },
  { value: "archive", label: "Archive team" },
];

function AssigneeCascaderSample() {
  return (
    <Cascader
      options={ASSIGNEE_CASCADER_OPTIONS}
      defaultValue={["design", "alex"]}
    >
      <CascaderTrigger
        placeholder="Assign to"
        className="studio-matrix__full"
      />
      <CascaderContent>
        <CascaderMenu>
          <CascaderColumn>
            <CascaderItemGroup label="Teams" showDivider>
              <CascaderItem
                value="design"
                showMoreFunction
                moreAction={<GeneralSetting aria-hidden />}
              />
            </CascaderItemGroup>
            <CascaderItemGroup label="Danger zone">
              <CascaderItem
                value="archive"
                variant="dangerous"
                showFunctionIcon={false}
              />
            </CascaderItemGroup>
          </CascaderColumn>
          <CascaderColumn>
            <CascaderItemGroup label="Members">
              {ASSIGNEE_MEMBERS.map((person) => (
                <CascaderItem
                  key={person.value}
                  value={person.value}
                  pathPrefix={["design"]}
                  layout="people"
                  subtitle={person.subtitle}
                  itemFunction="radio"
                />
              ))}
            </CascaderItemGroup>
          </CascaderColumn>
        </CascaderMenu>
      </CascaderContent>
    </Cascader>
  );
}

function TeamMultiSelectSample({
  size = "regular",
  allRound,
  error,
  disabled,
  value = ["design"],
}: {
  size?: FormSize;
  allRound?: boolean;
  error?: boolean;
  disabled?: boolean;
  value?: readonly string[];
}) {
  return (
    <MultiSelect
      options={TEAM_OPTIONS}
      defaultValue={value}
      size={size}
      allRound={allRound}
      error={error}
      disabled={disabled}
      placeholder="Select teams"
      aria-label="Teams"
      className="studio-matrix__full"
    />
  );
}

function CheckboxSample({
  size = "default",
  round,
  disabled,
  state = "unchecked",
  label,
}: {
  size?: "default" | "huge";
  round?: boolean;
  disabled?: boolean;
  state?: "unchecked" | "checked" | "indeterminate";
  label: string;
}) {
  const id = useId();
  return (
    <span className="studio-matrix__row studio-matrix__row--nowrap">
      <Checkbox
        id={id}
        size={size}
        round={round}
        disabled={disabled}
        defaultChecked={
          state === "checked"
            ? true
            : state === "indeterminate"
              ? "indeterminate"
              : undefined
        }
      />
      <Label htmlFor={id}>{label}</Label>
    </span>
  );
}

function RadioSample({
  variant = "normal",
  direction = "vertical",
  disabled,
  readOnly,
}: {
  variant?: "normal" | "card";
  direction?: "vertical" | "horizontal";
  disabled?: boolean;
  readOnly?: boolean;
}) {
  const id = useId();
  return (
    <RadioGroup
      defaultValue="a"
      direction={direction}
      disabled={disabled}
      readOnly={readOnly}
    >
      <RadioInput
        id={`${id}-a`}
        value="a"
        title="Option A"
        description="First choice"
        variant={variant}
      />
      <RadioInput
        id={`${id}-b`}
        value="b"
        title="Option B"
        description="Second choice"
        variant={variant}
      />
      <RadioInput
        id={`${id}-c`}
        value="c"
        title="Option C"
        description="Third choice"
        variant={variant}
      />
    </RadioGroup>
  );
}

function SliderSample({
  size = "default",
  range,
  tooltip,
  disabled,
  readOnly,
  vertical,
}: {
  size?: "default" | "big";
  range?: boolean;
  tooltip?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  vertical?: boolean;
}) {
  return (
    <Slider
      aria-label="Slider sample"
      size={size}
      type={range ? "range" : "default"}
      defaultValue={range ? [25, 75] : [50]}
      showValueTooltip={tooltip}
      disabled={disabled}
      readOnly={readOnly}
      orientation={vertical ? "vertical" : undefined}
      style={vertical ? { height: 120 } : undefined}
      className={vertical ? undefined : "studio-matrix__full"}
    />
  );
}

function RateSample({
  size = "default",
  allowHalf,
  disabled,
  readOnly,
  type = "star",
  allowClear,
}: {
  size?: "default" | "small" | "big";
  allowHalf?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  type?: "star" | "like";
  allowClear?: boolean;
}) {
  return (
    <Rate
      size={size}
      type={type}
      defaultValue={allowHalf ? 3.5 : 3}
      allowHalf={allowHalf}
      disabled={disabled}
      readOnly={readOnly}
      allowClear={allowClear}
    />
  );
}

function DateSample({
  size = "regular",
  mode = "single",
  enableTime = false,
  disabled,
  error,
  allRound,
}: {
  size?: FormSize;
  mode?: "single" | "range";
  enableTime?: boolean;
  disabled?: boolean;
  error?: boolean;
  allRound?: boolean;
}) {
  const [single, setSingle] = useState<Date | undefined>(
    () => new Date(2026, 11, 12)
  );
  const [range, setRange] = useState<DateRange>(() => ({
    from: new Date(2026, 11, 1),
    to: new Date(2026, 11, 15),
  }));

  // DatePickerFieldProps carries the native input `defaultValue` type, so an
  // uncontrolled value cannot be typed as Date. Drive the sample with `value`.
  const handleValueChange = (next: Date | DateRange | undefined) => {
    if (mode === "range") {
      setRange((next as DateRange | undefined) ?? {});
    } else {
      setSingle(next as Date | undefined);
    }
  };

  return (
    <DatePickerField
      mode={mode}
      size={size}
      enableTime={enableTime}
      disabled={disabled}
      error={error}
      allRound={allRound}
      value={mode === "range" ? range : single}
      onValueChange={handleValueChange}
      className="studio-matrix__full"
    />
  );
}

function TimeSample({
  size = "regular",
  showSeconds,
  disabled,
  error,
  allRound,
}: {
  size?: FormSize;
  showSeconds?: boolean;
  disabled?: boolean;
  error?: boolean;
  allRound?: boolean;
}) {
  return (
    <TimePickerField
      size={size}
      showSeconds={showSeconds}
      disabled={disabled}
      error={error}
      allRound={allRound}
      defaultValue={
        showSeconds
          ? { hours: 16, minutes: 45, seconds: 20 }
          : { hours: 9, minutes: 30 }
      }
      className="studio-matrix__full"
    />
  );
}

function WheelSample({
  loop,
  variant = "time",
}: {
  loop?: boolean;
  variant?: "time" | "size";
}) {
  const [hour, setHour] = useState("09");
  const [minute, setMinute] = useState("30");
  const [size, setSize] = useState<(typeof SIZES)[number]>("M");

  return (
    <div className="studio-scroll-picker-shell">
      <ScrollPicker>
        {variant === "time" ? (
          <>
            <ScrollPickerColumn
              aria-label="Hours"
              values={HOURS}
              value={hour}
              onChange={setHour}
              loop={loop}
            />
            <ScrollPickerColumn
              aria-label="Minutes"
              values={MINUTES}
              value={minute}
              onChange={setMinute}
              loop={loop}
            />
          </>
        ) : (
          <ScrollPickerColumn
            aria-label="Size"
            values={SIZES}
            value={size}
            onChange={setSize}
            loop={loop}
          />
        )}
      </ScrollPicker>
    </div>
  );
}

function UploadSample({
  variant = "default",
  disabled,
  multiple,
}: {
  variant?: "default" | "large";
  disabled?: boolean;
  multiple?: boolean;
}) {
  return variant === "large" ? (
    <Upload
      style="large"
      title="Drop files here"
      description="PNG, JPG or SVG up to 10 MB"
      multiple={multiple}
      disabled={disabled}
    />
  ) : (
    <Upload label="Upload file" multiple={multiple} disabled={disabled} />
  );
}

/** A live single-file list: uploading animates to success, error retries,
 *  and remove clears the row until it is restored. */
function UploadListSample({
  variant,
  status,
}: {
  variant: UploadListVariant;
  status: UploadListItemStatus;
}) {
  const initialProgress = status === "uploading" ? 35 : 100;
  const [item, setItem] = useState<{
    status: UploadListItemStatus;
    progress: number;
  }>({ status, progress: initialProgress });
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    if (item.status !== "uploading") return;
    const timer = setInterval(() => {
      setItem((prev) => {
        if (prev.status !== "uploading") return prev;
        const next = prev.progress + 15;
        return next >= 100
          ? { status: "success", progress: 100 }
          : { status: "uploading", progress: next };
      });
    }, 700);
    return () => clearInterval(timer);
  }, [item.status]);

  if (removed) {
    return (
      <Button
        mode="noBackgroundCustom"
        size="small"
        onClick={() => {
          setRemoved(false);
          setItem({ status, progress: initialProgress });
        }}
      >
        Restore file
      </Button>
    );
  }

  return (
    <UploadList variant={variant} className="studio-matrix__upload-list">
      <UploadListItem
        fileName="brand-assets.fig"
        description="2.4 MB"
        status={item.status}
        progress={item.progress}
        onRetry={() => setItem({ status: "uploading", progress: 0 })}
        onPreview={() => undefined}
        onRemove={() => setRemoved(true)}
      />
    </UploadList>
  );
}

function ColorSample({
  fluid,
  defaultValue,
}: {
  fluid?: boolean;
  defaultValue: string;
}) {
  return (
    <ColorPicker defaultValue={defaultValue}>
      <ColorPickerTrigger
        className={
          fluid ? "studio-color-trigger--fluid" : "studio-color-trigger"
        }
      />
      <ColorPickerContent showEyedropper showPresets />
    </ColorPicker>
  );
}

type FieldExtras = {
  error?: string;
  required?: boolean;
  description?: string;
};

function FieldInput({ error, required, description }: FieldExtras) {
  const id = useId();
  return (
    <FormField
      label="Email"
      htmlFor={id}
      required={required}
      error={error}
      description={description}
    >
      <Input
        id={id}
        type="email"
        placeholder="you@example.com"
        error={Boolean(error)}
        leftIcon={<GeneralSetting width={14} height={14} aria-hidden />}
      />
    </FormField>
  );
}

function FieldSelect({ error, required, description }: FieldExtras) {
  const id = useId();
  return (
    <FormField
      label="Plan"
      htmlFor={id}
      required={required}
      error={error}
      description={description}
    >
      <Select defaultValue="pro">
        <SelectTrigger
          id={id}
          placeholder="Choose a plan"
          valueText="Pro"
          error={Boolean(error)}
          className="studio-matrix__full"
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
  );
}

function FieldTextarea({ error, required, description }: FieldExtras) {
  const id = useId();
  return (
    <FormField
      label="Notes"
      htmlFor={id}
      required={required}
      error={error}
      description={description}
    >
      <Textarea
        id={id}
        rows={3}
        placeholder="Write a short note"
        error={Boolean(error)}
      />
    </FormField>
  );
}

/* ---------- pages ---------- */

function CascaderPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Cascader"
      zh="级联选择"
      description="Path-aware columns for deep option trees, with search and field triggers."
      uiSdk
    >
      <ShowcaseCard
        title="Sizes × states"
        description="Regular and big triggers with rounded, error, disabled and change-on-select variants."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Cascader — size against trigger state."
          columns={["regular", "big"]}
          minWidth={420}
          rows={[
            {
              label: "default",
              hint: "leaf-only commit",
              cells: (["regular", "big"] as const).map((size) => (
                <RegionCascaderSample
                  key={size}
                  size={size}
                  changeOnSelect={false}
                />
              )),
            },
            {
              label: "allRound",
              cells: (["regular", "big"] as const).map((size) => (
                <RegionCascaderSample key={size} size={size} allRound />
              )),
            },
            {
              label: "error",
              cells: (["regular", "big"] as const).map((size) => (
                <RegionCascaderSample key={size} size={size} error />
              )),
            },
            {
              label: "disabled",
              cells: (["regular", "big"] as const).map((size) => (
                <RegionCascaderSample key={size} size={size} disabled />
              )),
            },
            {
              label: "changeOnSelect",
              hint: "commits every level",
              cells: (["regular", "big"] as const).map((size) => (
                <RegionCascaderSample key={size} size={size} changeOnSelect />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Appearance"
        description="Default, outline and no-background triggers — hover, open and Tab-focus to test each surface."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Cascader — appearance against size and state."
          columns={["default", "outline", "no-background"]}
          minWidth={640}
          rows={[
            {
              label: "regular",
              cells: APPEARANCES.map((appearance) => (
                <RegionCascaderSample
                  key={appearance}
                  appearance={appearance}
                />
              )),
            },
            {
              label: "big",
              cells: APPEARANCES.map((appearance) => (
                <RegionCascaderSample
                  key={appearance}
                  appearance={appearance}
                  size="big"
                />
              )),
            },
            {
              label: "allRound",
              cells: APPEARANCES.map((appearance) => (
                <RegionCascaderSample
                  key={appearance}
                  appearance={appearance}
                  allRound
                />
              )),
            },
            {
              label: "disabled",
              cells: APPEARANCES.map((appearance) => (
                <RegionCascaderSample
                  key={appearance}
                  appearance={appearance}
                  disabled
                />
              )),
            },
            {
              label: "error",
              cells: APPEARANCES.map((appearance) => (
                <RegionCascaderSample
                  key={appearance}
                  appearance={appearance}
                  error
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Menu items"
        description="People rows with captions, a MoreFunction slot, a dangerous action and a disabled member."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Cascader — menu item layouts and styles."
          columns={["people · more · dangerous"]}
          minWidth={420}
          rows={[
            {
              label: "assignee",
              cells: [<AssigneeCascaderSample key="assignee" />],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Rich option trees"
        description="A four-level region tree and a wide category tree."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Cascader — option tree shapes."
          columns={["region tree", "category tree"]}
          minWidth={420}
          rows={[
            {
              label: "four levels",
              cells: [
                <RegionCascaderSample key="region" />,
                <CascaderField
                  key="category"
                  options={categoryCascaderOptions}
                  defaultValue={["digital", "phones", "flagship"]}
                  placeholder="Select category"
                  changeOnSelect
                  className="studio-matrix__full"
                />,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function CheckboxPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Checkbox"
      zh="复选框"
      description="Binary and mixed states, round and huge variants, and full checkbox rows."
      uiSdk
    >
      <ShowcaseCard
        title="Sizes × states"
        description="Default and huge boxes across unchecked, checked, mixed, round and disabled."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Checkbox — size against checked state."
          columns={["default", "huge"]}
          minWidth={420}
          rows={[
            {
              label: "unchecked",
              cells: [
                <CheckboxSample key="default" label="Unchecked" />,
                <CheckboxSample key="huge" size="huge" label="Unchecked" />,
              ],
            },
            {
              label: "checked",
              cells: [
                <CheckboxSample
                  key="default"
                  state="checked"
                  label="Checked"
                />,
                <CheckboxSample
                  key="huge"
                  size="huge"
                  state="checked"
                  label="Checked"
                />,
              ],
            },
            {
              label: "indeterminate",
              cells: [
                <CheckboxSample
                  key="default"
                  state="indeterminate"
                  label="Mixed"
                />,
                <CheckboxSample
                  key="huge"
                  size="huge"
                  state="indeterminate"
                  label="Mixed"
                />,
              ],
            },
            {
              label: "round",
              cells: [
                <CheckboxSample
                  key="default"
                  round
                  state="checked"
                  label="Round"
                />,
                <CheckboxSample
                  key="huge"
                  size="huge"
                  round
                  state="checked"
                  label="Round"
                />,
              ],
            },
            {
              label: "disabled · checked",
              cells: [
                <CheckboxSample
                  key="default"
                  disabled
                  state="checked"
                  label="Disabled"
                />,
                <CheckboxSample
                  key="huge"
                  size="huge"
                  disabled
                  state="checked"
                  label="Disabled"
                />,
              ],
            },
            {
              label: "disabled · unchecked",
              cells: [
                <CheckboxSample key="default" disabled label="Disabled" />,
                <CheckboxSample
                  key="huge"
                  size="huge"
                  disabled
                  label="Disabled"
                />,
              ],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Groups & rows"
        description="A horizontal group plus icon-led checkbox rows."
        span="full"
        align="start"
      >
        <div className="studio-stack studio-fill">
          <CheckboxGroup direction="horizontal" className="studio-choice-grid">
            <div className="studio-choice">
              <Checkbox
                id="cb-group-activity"
                value="activity"
                defaultChecked
              />
              <Label htmlFor="cb-group-activity">Activity</Label>
            </div>
            <div className="studio-choice">
              <Checkbox id="cb-group-email" value="email" />
              <Label htmlFor="cb-group-email">Email</Label>
            </div>
            <div className="studio-choice">
              <Checkbox id="cb-group-push" value="push" />
              <Label htmlFor="cb-group-push">Push</Label>
            </div>
          </CheckboxGroup>
          <CheckboxInput
            id="cb-row-design"
            title="Design updates"
            description="Weekly notes from the design team"
            icon={<GeneralSetting aria-hidden />}
            defaultChecked
          />
          <CheckboxInput
            id="cb-row-people"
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

  return (
    <PageShell
      kicker={KICKER}
      name="ColorPicker"
      zh="颜色选择"
      description="Area, sliders and inputs on a themed panel that stays in sync with the palette."
      uiSdk
    >
      <ShowcaseCard
        title="Triggers"
        description="Default and fluid triggers over theme and custom starting values."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="ColorPicker — trigger width against starting value."
          columns={["default trigger", "fluid trigger"]}
          minWidth={440}
          rows={[
            {
              label: "theme color",
              cells: [
                <ColorSample key="default" defaultValue={primaryColor} />,
                <ColorSample key="fluid" fluid defaultValue={primaryColor} />,
              ],
            },
            {
              label: "custom color",
              cells: [
                <ColorSample key="default" defaultValue="rebeccapurple" />,
                <ColorSample key="fluid" fluid defaultValue="steelblue" />,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function DatePickerPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="DatePicker"
      zh="日期选择"
      description="Single dates, ranges and date-time values with a typed field."
      uiSdk
    >
      <ShowcaseCard
        title="Modes × sizes"
        description="Single, range and date-time fields at both sizes."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="DatePicker — mode against size."
          columns={["regular", "big"]}
          minWidth={440}
          rows={[
            {
              label: "single",
              cells: (["regular", "big"] as const).map((size) => (
                <DateSample key={size} size={size} mode="single" />
              )),
            },
            {
              label: "single + time",
              hint: "enableTime",
              cells: (["regular", "big"] as const).map((size) => (
                <DateSample key={size} size={size} mode="single" enableTime />
              )),
            },
            {
              label: "range",
              hint: "2px bottom range indicator",
              cells: (["regular", "big"] as const).map((size) => (
                <DateSample key={size} size={size} mode="range" />
              )),
            },
            {
              label: "range + time",
              cells: (["regular", "big"] as const).map((size) => (
                <DateSample key={size} size={size} mode="range" enableTime />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Field states"
        description="Disabled, error and all-round shells at both sizes."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="DatePicker — field state against size."
          columns={["regular", "big"]}
          minWidth={440}
          rows={[
            {
              label: "disabled",
              cells: (["regular", "big"] as const).map((size) => (
                <DateSample key={size} size={size} disabled />
              )),
            },
            {
              label: "error",
              cells: (["regular", "big"] as const).map((size) => (
                <DateSample key={size} size={size} error />
              )),
            },
            {
              label: "allRound",
              cells: (["regular", "big"] as const).map((size) => (
                <DateSample key={size} size={size} allRound />
              )),
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function FormFieldPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="FormField"
      zh="表单字段"
      description="Label, description and error plumbing shared by every Spiral control — here with react-hook-form + zod."
    >
      <ShowcaseCard
        title="Field anatomy"
        description="Default, error, required and description states across three controls."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="FormField — control type against field state."
          columns={["input", "select", "textarea"]}
          minWidth={640}
          rows={[
            {
              label: "default",
              cells: [
                <FieldInput key="input" />,
                <FieldSelect key="select" />,
                <FieldTextarea key="textarea" />,
              ],
            },
            {
              label: "error",
              cells: [
                <FieldInput key="input" error="Enter a valid email address" />,
                <FieldSelect key="select" error="Choose a plan to continue" />,
                <FieldTextarea key="textarea" error="Notes are required" />,
              ],
            },
            {
              label: "required",
              cells: [
                <FieldInput key="input" required />,
                <FieldSelect key="select" required />,
                <FieldTextarea key="textarea" required />,
              ],
            },
            {
              label: "description",
              cells: [
                <FieldInput
                  key="input"
                  description="We never share your email."
                />,
                <FieldSelect
                  key="select"
                  description="You can change this later."
                />,
                <FieldTextarea
                  key="textarea"
                  description="Visible to your teammates."
                />,
              ],
            },
          ]}
        />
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
      description="Text entry with slots, badges, three appearances and the shared focus ring."
      uiSdk
    >
      <ShowcaseCard
        title="Sizes × slots"
        description="Regular and big inputs with leading, trailing and badge slots."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Input — size against slot composition."
          columns={["regular", "big"]}
          minWidth={440}
          rows={[
            {
              label: "default",
              cells: (["regular", "big"] as const).map((size) => (
                <Input key={size} size={size} placeholder="Placeholder" />
              )),
            },
            {
              label: "filled",
              cells: (["regular", "big"] as const).map((size) => (
                <Input key={size} size={size} defaultValue="Filled value" />
              )),
            },
            {
              label: "leftIcon",
              cells: (["regular", "big"] as const).map((size) => (
                <Input
                  key={size}
                  size={size}
                  placeholder="Search"
                  leftIcon={
                    <GeneralSetting width={14} height={14} aria-hidden />
                  }
                />
              )),
            },
            {
              label: "rightIcon",
              cells: (["regular", "big"] as const).map((size) => (
                <Input
                  key={size}
                  size={size}
                  placeholder="Continue"
                  rightIcon={
                    <DirectionArrowRight width={14} height={14} aria-hidden />
                  }
                />
              )),
            },
            {
              label: "badges",
              cells: (["regular", "big"] as const).map((size) => (
                <Input
                  key={size}
                  size={size}
                  placeholder="With badges"
                  leftBadge="New"
                  rightBadge={<Badge style="success">Live</Badge>}
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="States"
        description="Rounded, error, disabled and read-only shells."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Input — state against size."
          columns={["regular", "big"]}
          minWidth={440}
          rows={[
            {
              label: "allRound",
              cells: (["regular", "big"] as const).map((size) => (
                <Input key={size} size={size} allRound defaultValue="Rounded" />
              )),
            },
            {
              label: "error",
              cells: (["regular", "big"] as const).map((size) => (
                <Input key={size} size={size} error defaultValue="Invalid" />
              )),
            },
            {
              label: "disabled",
              cells: (["regular", "big"] as const).map((size) => (
                <Input
                  key={size}
                  size={size}
                  disabled
                  defaultValue="Disabled"
                />
              )),
            },
            {
              label: "readOnly",
              cells: (["regular", "big"] as const).map((size) => (
                <Input
                  key={size}
                  size={size}
                  readOnly
                  defaultValue="Read only"
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Appearance"
        description="Default, outline and no-background shells — type, focus and hover to test each surface."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Input — appearance against size and state."
          columns={["default", "outline", "no-background"]}
          minWidth={640}
          rows={[
            {
              label: "regular",
              cells: APPEARANCES.map((appearance) => (
                <Input
                  key={appearance}
                  appearance={appearance}
                  placeholder="Placeholder"
                />
              )),
            },
            {
              label: "big",
              cells: APPEARANCES.map((appearance) => (
                <Input
                  key={appearance}
                  appearance={appearance}
                  size="big"
                  defaultValue="Filled value"
                />
              )),
            },
            {
              label: "allRound",
              cells: APPEARANCES.map((appearance) => (
                <Input
                  key={appearance}
                  appearance={appearance}
                  allRound
                  defaultValue="Rounded"
                />
              )),
            },
            {
              label: "disabled",
              cells: APPEARANCES.map((appearance) => (
                <Input
                  key={appearance}
                  appearance={appearance}
                  disabled
                  defaultValue="Disabled"
                />
              )),
            },
            {
              label: "error",
              cells: APPEARANCES.map((appearance) => (
                <Input
                  key={appearance}
                  appearance={appearance}
                  error
                  defaultValue="Invalid"
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function NumberInputPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="NumberInput"
      zh="数字输入"
      description="Stepped numeric entry with three appearances, min/max clamping, badges and a monospaced style."
      uiSdk
    >
      <ShowcaseCard
        title="Sizes × styles"
        description="Default and monospaced figures with and without steppers."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="NumberInput — size against numeric style."
          columns={["regular", "big"]}
          minWidth={420}
          rows={[
            {
              label: "default",
              cells: (["regular", "big"] as const).map((size) => (
                <NumberInput key={size} size={size} defaultValue={7} />
              )),
            },
            {
              label: "monospaced",
              hint: "numberStyle",
              cells: (["regular", "big"] as const).map((size) => (
                <NumberInput
                  key={size}
                  size={size}
                  defaultValue={19.99}
                  numberStyle="monospaced"
                />
              )),
            },
            {
              label: "no controls",
              cells: (["regular", "big"] as const).map((size) => (
                <NumberInput
                  key={size}
                  size={size}
                  defaultValue={42}
                  showControls={false}
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="States & slots"
        description="Rounded, error, disabled, icons and currency badges."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="NumberInput — state against size."
          columns={["regular", "big"]}
          minWidth={420}
          rows={[
            {
              label: "allRound",
              cells: (["regular", "big"] as const).map((size) => (
                <NumberInput key={size} size={size} allRound defaultValue={3} />
              )),
            },
            {
              label: "error",
              cells: (["regular", "big"] as const).map((size) => (
                <NumberInput key={size} size={size} error defaultValue={-4} />
              )),
            },
            {
              label: "disabled",
              cells: (["regular", "big"] as const).map((size) => (
                <NumberInput key={size} size={size} disabled defaultValue={3} />
              )),
            },
            {
              label: "readOnly",
              cells: (["regular", "big"] as const).map((size) => (
                <NumberInput
                  key={size}
                  size={size}
                  readOnly
                  defaultValue={12}
                />
              )),
            },
            {
              label: "leftIcon + badge",
              cells: (["regular", "big"] as const).map((size) => (
                <NumberInput
                  key={size}
                  size={size}
                  defaultValue={3}
                  leftIcon={
                    <GeneralSetting width={14} height={14} aria-hidden />
                  }
                  rightBadge="USD"
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Appearance × numberStyle"
        description="Three shell appearances crossed with default and monospaced figures."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="NumberInput — appearance against numeric style."
          columns={["default", "monospaced"]}
          minWidth={480}
          rows={APPEARANCES.map((appearance) => ({
            label: appearance,
            hint: "appearance",
            cells: (["default", "monospaced"] as const).map((numberStyle) => (
              <NumberInput
                key={numberStyle}
                appearance={appearance}
                numberStyle={numberStyle}
                defaultValue={numberStyle === "monospaced" ? 19.99 : 7}
              />
            )),
          }))}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function RadioGroupPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="RadioGroup"
      zh="单选组"
      description="One choice from a set, as standard rows or selectable cards."
      uiSdk
    >
      <ShowcaseCard
        title="Variants × direction"
        description="Normal rows and cards in vertical and horizontal groups — the 2px gradient unselected ring shows in enabled and disabled states."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="RadioGroup — input variant against group direction and state."
          columns={["normal", "card"]}
          minWidth={520}
          rows={[
            {
              label: "vertical",
              hint: "2px gradient unselected ring",
              cells: [
                <RadioSample key="normal" direction="vertical" />,
                <RadioSample key="card" variant="card" direction="vertical" />,
              ],
            },
            {
              label: "horizontal",
              cells: [
                <RadioSample key="normal" direction="horizontal" />,
                <RadioSample
                  key="card"
                  variant="card"
                  direction="horizontal"
                />,
              ],
            },
            {
              label: "disabled",
              hint: "ring swaps to disabled tokens",
              cells: [
                <RadioSample key="normal" disabled />,
                <RadioSample key="card" variant="card" disabled />,
              ],
            },
            {
              label: "readOnly",
              cells: [
                <RadioSample key="normal" readOnly />,
                <RadioSample key="card" variant="card" readOnly />,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function ScrollPickerPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="ScrollPicker"
      zh="滚轮选择"
      description="Looping wheel columns with sticky snapping and keyboard support."
      uiSdk
    >
      <ShowcaseCard
        title="Loop × content"
        description="Looping and bounded columns for time and list data."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="ScrollPicker — loop behaviour against column content."
          columns={["looping", "bounded"]}
          minWidth={420}
          rows={[
            {
              label: "time wheels",
              cells: [
                <WheelSample key="loop" loop variant="time" />,
                <WheelSample key="bounded" loop={false} variant="time" />,
              ],
            },
            {
              label: "single column",
              cells: [
                <WheelSample key="loop" loop variant="size" />,
                <WheelSample key="bounded" loop={false} variant="size" />,
              ],
            },
          ]}
        />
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
        title="Sizes × states"
        description="Regular and big triggers with rounded, error and disabled states."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Select — size against trigger state."
          columns={["regular", "big"]}
          minWidth={440}
          rows={[
            {
              label: "default",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamSelectSample key={size} size={size} />
              )),
            },
            {
              label: "outline",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamSelectSample key={size} size={size} appearance="outline" />
              )),
            },
            {
              label: "no-background",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamSelectSample
                  key={size}
                  size={size}
                  appearance="no-background"
                />
              )),
            },
            {
              label: "allRound",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamSelectSample key={size} size={size} allRound />
              )),
            },
            {
              label: "error",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamSelectSample key={size} size={size} error />
              )),
            },
            {
              label: "disabled",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamSelectSample key={size} size={size} disabled />
              )),
            },
            {
              label: "placeholder",
              cells: (["regular", "big"] as const).map((size) => (
                <Select key={size}>
                  <SelectTrigger
                    size={size}
                    placeholder="Choose a team"
                    className="studio-matrix__full"
                  />
                  <SelectContent>
                    <SelectItemGroup>
                      <SelectItem value="design">Design</SelectItem>
                      <SelectItem value="engineering">Engineering</SelectItem>
                    </SelectItemGroup>
                  </SelectContent>
                </Select>
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Rich content"
        description="Grouped sections with a flyout submenu, people rows, title rows, pinned slots and dangerous actions."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Select — menu composition."
          columns={[
            "groups + submenu",
            "people",
            "title layout",
            "slots + dangerous",
          ]}
          minWidth={760}
          rows={[
            {
              label: "menu item types",
              cells: [
                <RichSelectSample key="rich" />,
                <PeopleSelectSample key="people" />,
                <TitleSelectSample key="title" />,
                <SlotsAndDangerousSelectSample key="slots" />,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function MultiSelectPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="MultiSelect"
      zh="多选"
      description="Stacked tags with keyboard removal and a popover that stays open."
      uiSdk
    >
      <ShowcaseCard
        title="Sizes × states"
        description="Regular and big fields with rounded, error, disabled and multi-tag content."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="MultiSelect — size against field state."
          columns={["regular", "big"]}
          minWidth={440}
          rows={[
            {
              label: "default",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamMultiSelectSample key={size} size={size} />
              )),
            },
            {
              label: "allRound",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamMultiSelectSample key={size} size={size} allRound />
              )),
            },
            {
              label: "error",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamMultiSelectSample key={size} size={size} error />
              )),
            },
            {
              label: "disabled",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamMultiSelectSample key={size} size={size} disabled />
              )),
            },
            {
              label: "many selected",
              hint: "tags wrap",
              cells: (["regular", "big"] as const).map((size) => (
                <TeamMultiSelectSample
                  key={size}
                  size={size}
                  value={["design", "engineering", "research"]}
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function RatePage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Rate"
      zh="评分"
      description="Star and like ratings with hover previews, half steps and keyboard control."
      uiSdk
    >
      <ShowcaseCard
        title="Types × states"
        description="Star and like scales across sizes, half steps, disabled and read-only."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Rate — rating type against size and state."
          columns={["star", "like"]}
          minWidth={420}
          rows={[
            {
              label: "default",
              cells: [
                <RateSample key="star" type="star" />,
                <RateSample key="like" type="like" />,
              ],
            },
            {
              label: "half steps",
              cells: [
                <RateSample key="star" type="star" allowHalf />,
                <RateSample key="like" type="like" allowHalf />,
              ],
            },
            {
              label: "small",
              cells: [
                <RateSample key="star" type="star" size="small" />,
                <RateSample key="like" type="like" size="small" />,
              ],
            },
            {
              label: "big",
              cells: [
                <RateSample key="star" type="star" size="big" />,
                <RateSample key="like" type="like" size="big" />,
              ],
            },
            {
              label: "disabled",
              cells: [
                <RateSample key="star" type="star" disabled />,
                <RateSample key="like" type="like" disabled />,
              ],
            },
            {
              label: "readOnly",
              cells: [
                <RateSample key="star" type="star" readOnly />,
                <RateSample key="like" type="like" readOnly />,
              ],
            },
            {
              label: "allowClear=false",
              cells: [
                <RateSample key="star" type="star" allowClear={false} />,
                <RateSample key="like" type="like" allowClear={false} />,
              ],
            },
          ]}
        />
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
        title="Addon compositions"
        description="Prefix, suffix, both and icon addons in horizontal and vertical groups."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="InputGroup — addon composition against orientation."
          columns={["horizontal", "vertical"]}
          minWidth={480}
          rows={[
            {
              label: "prefix",
              cells: [
                <InputGroup key="horizontal">
                  <InputGroupAddon>$</InputGroupAddon>
                  <Input placeholder="0.00" className="studio-input-grow" />
                </InputGroup>,
                <InputGroup key="vertical" orientation="vertical">
                  <InputGroupAddon>Amount</InputGroupAddon>
                  <InputGroupItem>
                    <Input placeholder="0.00" className="studio-input-grow" />
                  </InputGroupItem>
                </InputGroup>,
              ],
            },
            {
              label: "suffix",
              cells: [
                <InputGroup key="horizontal">
                  <Input
                    placeholder="workspace"
                    className="studio-input-grow"
                  />
                  <InputGroupAddon>.spiral.app</InputGroupAddon>
                </InputGroup>,
                <InputGroup key="vertical" orientation="vertical">
                  <InputGroupItem>
                    <Input
                      placeholder="workspace"
                      className="studio-input-grow"
                    />
                  </InputGroupItem>
                  <InputGroupAddon>.spiral.app</InputGroupAddon>
                </InputGroup>,
              ],
            },
            {
              label: "both addons",
              cells: [
                <InputGroup key="horizontal">
                  <InputGroupAddon>https://</InputGroupAddon>
                  <Input
                    placeholder="workspace"
                    className="studio-input-grow"
                  />
                  <InputGroupAddon>.spiral.app</InputGroupAddon>
                </InputGroup>,
                <InputGroup key="vertical" orientation="vertical">
                  <InputGroupAddon>https://</InputGroupAddon>
                  <InputGroupItem>
                    <Input
                      placeholder="workspace"
                      className="studio-input-grow"
                    />
                  </InputGroupItem>
                  <InputGroupAddon>.spiral.app</InputGroupAddon>
                </InputGroup>,
              ],
            },
            {
              label: "icon + shortcut",
              cells: [
                <InputGroup key="horizontal">
                  <InputGroupAddon>
                    <GeneralSetting width={14} height={14} aria-hidden />
                  </InputGroupAddon>
                  <Input
                    placeholder="Search settings"
                    className="studio-input-grow"
                  />
                  <InputGroupAddon>⌘K</InputGroupAddon>
                </InputGroup>,
                <InputGroup key="vertical" orientation="vertical">
                  <InputGroupAddon>
                    <GeneralSetting width={14} height={14} aria-hidden />
                  </InputGroupAddon>
                  <InputGroupItem>
                    <Input
                      placeholder="Search settings"
                      className="studio-input-grow"
                    />
                  </InputGroupItem>
                  <InputGroupAddon>⌘K</InputGroupAddon>
                </InputGroup>,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function SliderPage() {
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
        description="Single and range thumbs with sizes, tooltips, disabled and read-only."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Slider — track type against size and interaction state."
          columns={["single", "range"]}
          minWidth={520}
          rows={[
            {
              label: "default size",
              cells: [
                <SliderSample key="single" />,
                <SliderSample key="range" range />,
              ],
            },
            {
              label: "big size",
              cells: [
                <SliderSample key="single" size="big" />,
                <SliderSample key="range" range size="big" />,
              ],
            },
            {
              label: "showValueTooltip",
              cells: [
                <SliderSample key="single" tooltip />,
                <SliderSample key="range" range tooltip />,
              ],
            },
            {
              label: "disabled",
              cells: [
                <SliderSample key="single" disabled />,
                <SliderSample key="range" range disabled />,
              ],
            },
            {
              label: "readOnly",
              cells: [
                <SliderSample key="single" readOnly />,
                <SliderSample key="range" range readOnly />,
              ],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Vertical"
        description="The same tracks rotated for volume-style controls."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Slider — vertical orientation against size and tooltip."
          columns={["default size", "big size"]}
          rows={[
            {
              label: "vertical",
              cells: [
                <div key="default" className="studio-matrix__slider-vertical">
                  <SliderSample vertical />
                </div>,
                <div key="big" className="studio-matrix__slider-vertical">
                  <SliderSample vertical size="big" />
                </div>,
              ],
            },
            {
              label: "vertical + tooltip",
              cells: [
                <div key="default" className="studio-matrix__slider-vertical">
                  <SliderSample vertical tooltip />
                </div>,
                <div key="big" className="studio-matrix__slider-vertical">
                  <SliderSample vertical tooltip size="big" />
                </div>,
              ],
            },
          ]}
        />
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
        title="Sizes × content"
        description="Regular and big textareas with placeholders and slots."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Textarea — size against content slot."
          columns={["regular", "big"]}
          minWidth={440}
          rows={[
            {
              label: "placeholder",
              cells: (["regular", "big"] as const).map((size) => (
                <Textarea
                  key={size}
                  size={size}
                  rows={3}
                  placeholder="Write a short note"
                />
              )),
            },
            {
              label: "filled",
              cells: (["regular", "big"] as const).map((size) => (
                <Textarea
                  key={size}
                  size={size}
                  rows={3}
                  defaultValue="A filled multi-line value."
                />
              )),
            },
            {
              label: "with icon",
              cells: (["regular", "big"] as const).map((size) => (
                <Textarea
                  key={size}
                  size={size}
                  rows={3}
                  placeholder="Notes"
                  leftIcon={
                    <GeneralSetting width={14} height={14} aria-hidden />
                  }
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="States"
        description="Character controller, error, disabled and read-only."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Textarea — state against size."
          columns={["regular", "big"]}
          minWidth={440}
          rows={[
            {
              label: "controller",
              hint: "counter + resize handle",
              cells: (["regular", "big"] as const).map((size) => (
                <Textarea
                  key={size}
                  size={size}
                  rows={3}
                  maxLength={120}
                  placeholder="120 characters max"
                />
              )),
            },
            {
              label: "error",
              cells: (["regular", "big"] as const).map((size) => (
                <Textarea
                  key={size}
                  size={size}
                  rows={2}
                  error
                  defaultValue="Invalid copy"
                />
              )),
            },
            {
              label: "disabled",
              cells: (["regular", "big"] as const).map((size) => (
                <Textarea
                  key={size}
                  size={size}
                  rows={2}
                  disabled
                  defaultValue="Disabled copy"
                />
              )),
            },
            {
              label: "readOnly",
              cells: (["regular", "big"] as const).map((size) => (
                <Textarea
                  key={size}
                  size={size}
                  rows={2}
                  readOnly
                  defaultValue="Read-only copy"
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function TimePickerPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="TimePicker"
      zh="时间选择"
      description="Wheel selection with optional seconds and a typed field."
      uiSdk
    >
      <ShowcaseCard
        title="Sizes × states"
        description="Regular and big triggers with seconds, error, disabled and rounded states."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="TimePicker — size against trigger state."
          columns={["regular", "big"]}
          minWidth={420}
          rows={[
            {
              label: "hours & minutes",
              cells: (["regular", "big"] as const).map((size) => (
                <TimeSample key={size} size={size} />
              )),
            },
            {
              label: "with seconds",
              cells: (["regular", "big"] as const).map((size) => (
                <TimeSample key={size} size={size} showSeconds />
              )),
            },
            {
              label: "error",
              cells: (["regular", "big"] as const).map((size) => (
                <TimeSample key={size} size={size} error />
              )),
            },
            {
              label: "disabled",
              cells: (["regular", "big"] as const).map((size) => (
                <TimeSample key={size} size={size} disabled />
              )),
            },
            {
              label: "allRound",
              cells: (["regular", "big"] as const).map((size) => (
                <TimeSample key={size} size={size} allRound />
              )),
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function UploadPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Upload"
      zh="上传"
      description="Button-style and drop-zone uploads plus default and grouped file lists with live status."
    >
      <ShowcaseCard
        title="Styles × states"
        description="Button and drop-zone uploads with multiple and disabled states."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Upload — style against input state."
          columns={["button", "large dropzone"]}
          minWidth={520}
          rows={[
            {
              label: "default",
              cells: [
                <UploadSample key="button" />,
                <UploadSample key="large" variant="large" />,
              ],
            },
            {
              label: "multiple",
              cells: [
                <UploadSample key="button" multiple />,
                <UploadSample key="large" variant="large" multiple />,
              ],
            },
            {
              label: "disabled",
              cells: [
                <UploadSample key="button" disabled />,
                <UploadSample key="large" variant="large" disabled />,
              ],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="File lists × status"
        description="Default and grouped lists across uploading, success and error — retry, preview and remove are live."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="UploadList — variant against item status."
          columns={["default", "grouped"]}
          minWidth={560}
          rows={(["uploading", "success", "error"] as const).map((status) => ({
            label: status,
            hint:
              status === "uploading"
                ? "animated progress bar"
                : status === "error"
                  ? "retry + remove"
                  : "preview + remove",
            cells: (["default", "grouped"] as const).map((variant) => (
              <UploadListSample
                key={variant}
                variant={variant}
                status={status}
              />
            )),
          }))}
        />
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
