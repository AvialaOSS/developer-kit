import {
  DirectionArrowRight,
  GeneralSetting,
  SymbolAdd,
  SymbolLink,
} from "@aviala-design/icons";
import {
  Button,
  ButtonGroup,
  Link,
  SegmentatorGroup,
  SegmentatorItem,
  Switch,
  Label,
  type ButtonMode,
  type ButtonSize,
  type SegmentatorAppearance,
  type SegmentatorMode,
} from "@aviala-design/spiral";
import { useId, useState } from "react";
import { VariantMatrix } from "../VariantMatrix";
import { ShowcaseCard } from "../ShowcaseCard";
import { PageShell } from "./PageShell";

const KICKER = "基础输入 · Basic input";

const BUTTON_MODES: ButtonMode[] = [
  "primary",
  "second",
  "default",
  "noBackground",
  "destructive",
  "outline",
  "secondary",
  "tertiary",
  "tertiaryCustom",
  "defaultCustom",
  "noBackgroundCustom",
  "outlineCustom",
];

const BUTTON_SIZES: ButtonSize[] = ["small", "regular", "big"];
const STATE_MODES: ButtonMode[] = ["primary", "default", "second"];

const SEGMENTATOR_MODES: SegmentatorMode[] = ["nested", "tiled"];
const SEGMENTATOR_APPEARANCES: SegmentatorAppearance[] = ["themed", "normal"];

function SegmentatorSample({
  mode = "nested",
  appearance = "themed",
  allRound,
  equalWidth,
  iconOnly,
  direction = "horizontal",
  disabled,
  itemDisabled,
  count = 3,
}: {
  mode?: SegmentatorMode;
  appearance?: SegmentatorAppearance;
  allRound?: boolean;
  equalWidth?: boolean;
  iconOnly?: boolean;
  direction?: "horizontal" | "vertical";
  disabled?: boolean;
  itemDisabled?: boolean;
  count?: number;
}) {
  const items = [
    "Overview",
    "Activity",
    "Settings",
    "Members",
    "Billing",
    "Audit",
  ].slice(0, count);

  return (
    <SegmentatorGroup
      mode={mode}
      appearance={appearance}
      allRound={allRound}
      equalWidth={equalWidth}
      direction={direction}
      disabled={disabled}
      defaultValue="Overview"
      className={equalWidth ? "studio-matrix__full" : undefined}
    >
      {items.map((item, index) =>
        iconOnly ? (
          <SegmentatorItem
            key={item}
            value={item}
            iconOnly
            disabled={itemDisabled && index === 1}
            aria-label={item}
            leftIcon={<GeneralSetting width={13} height={13} aria-hidden />}
          />
        ) : (
          <SegmentatorItem
            key={item}
            value={item}
            disabled={itemDisabled && index === 1}
            leftIcon={
              index === 0 ? (
                <GeneralSetting width={13} height={13} aria-hidden />
              ) : index === 1 ? (
                <SymbolAdd width={13} height={13} aria-hidden />
              ) : undefined
            }
          >
            {item}
          </SegmentatorItem>
        )
      )}
    </SegmentatorGroup>
  );
}

function ButtonPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Button"
      zh="按钮"
      description="One action vocabulary across the system — choose weight, never re-style."
      uiSdk
    >
      <ShowcaseCard
        title="Modes × sizes"
        description="Every mode value across the small, regular and big scales."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Button — Figma mode variant against size."
          columns={BUTTON_SIZES}
          minWidth={520}
          rows={BUTTON_MODES.map((mode) => ({
            label: mode,
            cells: BUTTON_SIZES.map((size) => (
              <Button key={size} mode={mode} size={size}>
                {mode === "noBackground" || mode === "noBackgroundCustom"
                  ? "Quiet"
                  : mode === "destructive"
                    ? "Delete"
                    : "Action"}
              </Button>
            )),
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="States & compositions"
        description="Loading, disabled, rounded, compact, icon-only, icon pairs and rendered anchors."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Button — interaction states across three surface weights."
          columns={STATE_MODES}
          minWidth={520}
          rows={[
            {
              label: "default",
              cells: STATE_MODES.map((mode) => (
                <Button key={mode} mode={mode}>
                  Action
                </Button>
              )),
            },
            {
              label: "loading",
              hint: "busy, click-blocked",
              cells: STATE_MODES.map((mode) => (
                <Button key={mode} mode={mode} loading>
                  Saving
                </Button>
              )),
            },
            {
              label: "disabled",
              cells: STATE_MODES.map((mode) => (
                <Button key={mode} mode={mode} disabled>
                  Disabled
                </Button>
              )),
            },
            {
              label: "allRound",
              cells: STATE_MODES.map((mode) => (
                <Button key={mode} mode={mode} allRound>
                  Rounded
                </Button>
              )),
            },
            {
              label: "compact",
              hint: "minimum width released",
              cells: STATE_MODES.map((mode) => (
                <Button key={mode} mode={mode} compact>
                  Compact
                </Button>
              )),
            },
            {
              label: "iconOnly",
              cells: STATE_MODES.map((mode) => (
                <Button
                  key={mode}
                  mode={mode}
                  iconOnly
                  aria-label={`${mode} settings`}
                  leftIcon={
                    <GeneralSetting width={14} height={14} aria-hidden />
                  }
                />
              )),
            },
            {
              label: "leftIcon",
              cells: STATE_MODES.map((mode) => (
                <Button
                  key={mode}
                  mode={mode}
                  leftIcon={<SymbolAdd width={13} height={13} aria-hidden />}
                >
                  New
                </Button>
              )),
            },
            {
              label: "rightIcon",
              cells: STATE_MODES.map((mode) => (
                <Button
                  key={mode}
                  mode={mode}
                  rightIcon={
                    <DirectionArrowRight width={13} height={13} aria-hidden />
                  }
                >
                  Continue
                </Button>
              )),
            },
            {
              label: "leftIcon + rightIcon",
              cells: STATE_MODES.map((mode) => (
                <Button
                  key={mode}
                  mode={mode}
                  leftIcon={<SymbolAdd width={13} height={13} aria-hidden />}
                  rightIcon={
                    <DirectionArrowRight width={13} height={13} aria-hidden />
                  }
                >
                  Both
                </Button>
              )),
            },
            {
              label: "asChild",
              hint: "renders the passed anchor",
              cells: STATE_MODES.map((mode) => (
                <Button key={mode} mode={mode} asChild>
                  <a href="#button-demo">Anchor</a>
                </Button>
              )),
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function ButtonGroupPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="ButtonGroup"
      zh="按钮组"
      description="Paired actions with an optional caption, kept on one baseline."
    >
      <ShowcaseCard
        title="Action compositions"
        description="Pairs, triples, captions and icon-led primaries."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="ButtonGroup — action count against caption / icon composition."
          columns={["two actions", "three actions", "icon-led primary"]}
          minWidth={640}
          rows={[
            {
              label: "with caption",
              cells: [
                <ButtonGroup
                  key="pair"
                  description="Changes are visible to everyone in the workspace."
                >
                  <Button mode="primary">Save changes</Button>
                  <Button mode="default">Cancel</Button>
                </ButtonGroup>,
                <ButtonGroup
                  key="triple"
                  description="Changes are visible to everyone in the workspace."
                >
                  <Button mode="primary">Save</Button>
                  <Button mode="second">Duplicate</Button>
                  <Button mode="default">Preview</Button>
                </ButtonGroup>,
                <ButtonGroup
                  key="icon"
                  description="Create the first item in this workspace."
                >
                  <Button
                    mode="primary"
                    leftIcon={<SymbolAdd width={13} height={13} aria-hidden />}
                  >
                    New project
                  </Button>
                  <Button mode="default">Cancel</Button>
                </ButtonGroup>,
              ],
            },
            {
              label: "without caption",
              cells: [
                <ButtonGroup key="pair">
                  <Button mode="primary">Save changes</Button>
                  <Button mode="default">Cancel</Button>
                </ButtonGroup>,
                <ButtonGroup key="triple">
                  <Button mode="primary">Save</Button>
                  <Button mode="second">Duplicate</Button>
                  <Button mode="default">Preview</Button>
                </ButtonGroup>,
                <ButtonGroup key="icon">
                  <Button
                    mode="primary"
                    leftIcon={<SymbolAdd width={13} height={13} aria-hidden />}
                  >
                    New project
                  </Button>
                  <Button mode="default">Cancel</Button>
                </ButtonGroup>,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function LinkPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Link"
      zh="链接"
      description="Inline navigation that inherits the type scale and focus ring."
      uiSdk
    >
      <ShowcaseCard
        title="Levels × modes"
        description="Caption and text levels across both link modes, plus icon slots."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Link — typography level against mode and slot composition."
          columns={["caption", "text"]}
          minWidth={440}
          rows={[
            {
              label: "noBackground",
              cells: (["caption", "text"] as const).map((level) => (
                <Link key={level} href="#link-demo" level={level}>
                  Browse components
                </Link>
              )),
            },
            {
              label: "noBackgroundCustom",
              cells: (["caption", "text"] as const).map((level) => (
                <Link
                  key={level}
                  href="#link-demo"
                  level={level}
                  mode="noBackgroundCustom"
                >
                  Custom surface
                </Link>
              )),
            },
            {
              label: "leftIcon",
              cells: (["caption", "text"] as const).map((level) => (
                <Link
                  key={level}
                  href="#link-demo"
                  level={level}
                  leftIcon={<SymbolLink width={14} height={14} aria-hidden />}
                >
                  Linked item
                </Link>
              )),
            },
            {
              label: "rightIcon",
              cells: (["caption", "text"] as const).map((level) => (
                <Link
                  key={level}
                  href="#link-demo"
                  level={level}
                  rightIcon={
                    <DirectionArrowRight width={14} height={14} aria-hidden />
                  }
                >
                  Continue
                </Link>
              )),
            },
            {
              label: "iconOnly",
              cells: (["caption", "text"] as const).map((level) => (
                <Link
                  key={level}
                  href="#link-demo"
                  level={level}
                  iconOnly
                  aria-label={`${level} icon link`}
                  leftIcon={
                    <GeneralSetting width={14} height={14} aria-hidden />
                  }
                />
              )),
            },
            {
              label: "disabled",
              cells: (["caption", "text"] as const).map((level) => (
                <Link key={level} href="#link-demo" level={level} disabled>
                  Disabled link
                </Link>
              )),
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function SegmentatorPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Segmentator"
      zh="分段器"
      description="A tactile segmented control with drag support and two visual modes."
    >
      <ShowcaseCard
        title="Mode × appearance"
        description="Nested and tiled modes on both the themed and neutral normal surfaces."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Segmentator — mode against appearance."
          columns={SEGMENTATOR_MODES}
          rows={SEGMENTATOR_APPEARANCES.map((appearance) => ({
            label: appearance,
            cells: SEGMENTATOR_MODES.map((mode) => (
              <SegmentatorSample
                key={mode}
                mode={mode}
                appearance={appearance}
              />
            )),
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Shape flags"
        description="Default, all-round, equal-width and icon-only groups in both modes."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Segmentator — shape and content flags against mode."
          columns={["default", "allRound", "equalWidth", "iconOnly"]}
          minWidth={560}
          rows={SEGMENTATOR_MODES.map((mode) => ({
            label: mode,
            cells: [
              <SegmentatorSample key="default" mode={mode} />,
              <SegmentatorSample key="allRound" mode={mode} allRound />,
              <div key="equalWidth" className="studio-matrix__stage">
                <SegmentatorSample mode={mode} equalWidth />
              </div>,
              <SegmentatorSample key="iconOnly" mode={mode} iconOnly />,
            ],
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Vertical direction"
        description="Both appearances stacked for dense settings panels."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Segmentator — vertical direction against appearance."
          columns={SEGMENTATOR_APPEARANCES}
          rows={[
            {
              label: "direction=vertical",
              cells: SEGMENTATOR_APPEARANCES.map((appearance) => (
                <SegmentatorSample
                  key={appearance}
                  direction="vertical"
                  appearance={appearance}
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Disabled"
        description="A disabled group and a single disabled item."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Segmentator — disabled group versus disabled item."
          columns={["group disabled", "item disabled"]}
          rows={[
            {
              label: "nested",
              cells: [
                <SegmentatorSample key="group" disabled />,
                <SegmentatorSample key="item" itemDisabled />,
              ],
            },
            {
              label: "tiled",
              cells: [
                <SegmentatorSample key="group" mode="tiled" disabled />,
                <SegmentatorSample key="item" mode="tiled" itemDisabled />,
              ],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Horizontal overflow"
        description="Long groups scroll horizontally inside a constrained container."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Segmentator — overflow behaviour in a narrow container."
          columns={["nested · themed", "nested · normal", "tiled · themed"]}
          minWidth={640}
          rows={[
            {
              label: "overflow-x",
              hint: "pan or drag the rail",
              cells: [
                <div
                  key="nested-themed"
                  className="studio-matrix__stage studio-matrix__stage--narrow"
                >
                  <SegmentatorSample count={6} />
                </div>,
                <div
                  key="nested-normal"
                  className="studio-matrix__stage studio-matrix__stage--narrow"
                >
                  <SegmentatorSample count={6} appearance="normal" />
                </div>,
                <div
                  key="tiled-themed"
                  className="studio-matrix__stage studio-matrix__stage--narrow"
                >
                  <SegmentatorSample count={6} mode="tiled" />
                </div>,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function SwitchPage() {
  const id = useId();
  const [autoSave, setAutoSave] = useState(true);
  const [sync, setSync] = useState(false);

  return (
    <PageShell
      kicker={KICKER}
      name="Switch"
      zh="开关"
      description="A single on/off decision at two sizes, with the same focus language as inputs."
      uiSdk
    >
      <ShowcaseCard
        title="Sizes × states"
        description="Regular and small tracks in on, off, enabled and disabled states."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Switch — size against checked and disabled states."
          columns={["regular", "small"]}
          rows={[
            {
              label: "unchecked",
              cells: [
                <Switch key="regular" aria-label="Regular unchecked" />,
                <Switch
                  key="small"
                  size="small"
                  aria-label="Small unchecked"
                />,
              ],
            },
            {
              label: "checked",
              cells: [
                <Switch
                  key="regular"
                  defaultChecked
                  aria-label="Regular checked"
                />,
                <Switch
                  key="small"
                  size="small"
                  defaultChecked
                  aria-label="Small checked"
                />,
              ],
            },
            {
              label: "disabled · unchecked",
              cells: [
                <Switch
                  key="regular"
                  disabled
                  aria-label="Regular disabled unchecked"
                />,
                <Switch
                  key="small"
                  size="small"
                  disabled
                  aria-label="Small disabled unchecked"
                />,
              ],
            },
            {
              label: "disabled · checked",
              cells: [
                <Switch
                  key="regular"
                  disabled
                  defaultChecked
                  aria-label="Regular disabled checked"
                />,
                <Switch
                  key="small"
                  size="small"
                  disabled
                  defaultChecked
                  aria-label="Small disabled checked"
                />,
              ],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Live toggles"
        description="Click the switches or their labels."
        span="full"
        align="start"
      >
        <div className="studio-switch-list">
          <div className="studio-switch-row">
            <Label htmlFor={`${id}-sw-auto`}>Auto save</Label>
            <Switch
              id={`${id}-sw-auto`}
              checked={autoSave}
              onCheckedChange={setAutoSave}
            />
          </div>
          <div className="studio-switch-row">
            <Label htmlFor={`${id}-sw-sync`}>Sync theme</Label>
            <Switch
              id={`${id}-sw-sync`}
              checked={sync}
              onCheckedChange={setSync}
            />
          </div>
          <p className="studio-note">
            Auto save {autoSave ? "on" : "off"} · Sync theme{" "}
            {sync ? "on" : "off"}
          </p>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

export { ButtonGroupPage, ButtonPage, LinkPage, SegmentatorPage, SwitchPage };
