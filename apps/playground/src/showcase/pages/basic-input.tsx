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
} from "@aviala-design/spiral";
import { useId, useState } from "react";
import { ShowcaseCard } from "../ShowcaseCard";
import { PageShell } from "./PageShell";

const KICKER = "基础输入 · Basic input";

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
        title="Modes"
        description="Five surface weights from primary to quiet, plus destructive."
      >
        <div className="studio-row studio-row--center">
          <Button mode="primary">Primary</Button>
          <Button mode="second">Second</Button>
          <Button mode="default">Default</Button>
          <Button mode="noBackground">Quiet</Button>
          <Button mode="destructive">Delete</Button>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Sizes"
        description="Four sizes plus a tight icon-only scale."
      >
        <div className="studio-actions-demo">
          <div className="studio-row studio-row--center">
            <Button size="tiny">Tiny</Button>
            <Button size="small">Small</Button>
            <Button size="regular">Regular</Button>
            <Button size="big">Big</Button>
          </div>
          <div className="studio-row">
            <Button
              size="tiny"
              iconOnly
              aria-label="Settings tiny"
              leftIcon={<GeneralSetting width={12} height={12} aria-hidden />}
            />
            <Button
              size="small"
              iconOnly
              aria-label="Settings small"
              leftIcon={<GeneralSetting width={13} height={13} aria-hidden />}
            />
            <Button
              size="regular"
              iconOnly
              aria-label="Settings regular"
              leftIcon={<GeneralSetting width={15} height={15} aria-hidden />}
            />
            <Button
              size="big"
              iconOnly
              aria-label="Settings big"
              leftIcon={<GeneralSetting width={17} height={17} aria-hidden />}
            />
          </div>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="States"
        description="Loading, disabled, rounded, icon pairs and rendered anchors."
        span="full"
      >
        <div className="studio-actions-demo studio-actions-demo--snug">
          <div className="studio-row studio-row--center">
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
            <Button allRound>Rounded</Button>
            <Button
              leftIcon={<SymbolAdd width={13} height={13} aria-hidden />}
              rightIcon={
                <DirectionArrowRight width={13} height={13} aria-hidden />
              }
            >
              With icons
            </Button>
          </div>
          <Button
            asChild
            mode="default"
            rightIcon={
              <DirectionArrowRight width={13} height={13} aria-hidden />
            }
          >
            <a href="#button-demo">Rendered as an anchor</a>
          </Button>
        </div>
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
        title="Paired actions"
        description="A primary action next to a quiet companion."
      >
        <ButtonGroup description="Changes are visible to everyone in the workspace.">
          <Button mode="primary">Save changes</Button>
          <Button mode="default">Cancel</Button>
        </ButtonGroup>
      </ShowcaseCard>

      <ShowcaseCard
        title="Three actions"
        description="A longer row with an icon-led primary."
      >
        <ButtonGroup>
          <Button
            mode="primary"
            leftIcon={<SymbolAdd width={13} height={13} aria-hidden />}
          >
            New project
          </Button>
          <Button mode="second">Duplicate</Button>
          <Button mode="default">Preview</Button>
        </ButtonGroup>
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
        title="Levels"
        description="Caption and text links with leading and trailing icons."
      >
        <div className="studio-stack studio-fill studio-stack--tight">
          <Link
            href="#link-demo"
            level="caption"
            leftIcon={<GeneralSetting width={12} height={12} aria-hidden />}
            rightIcon={<GeneralSetting width={12} height={12} aria-hidden />}
          >
            Caption link
          </Link>
          <Link
            href="#link-demo"
            level="text"
            mode="noBackgroundCustom"
            leftIcon={<SymbolLink width={14} height={14} aria-hidden />}
          >
            Text link with a leading icon
          </Link>
          <Link
            href="#link-demo"
            level="text"
            rightIcon={<DirectionArrowRight width={14} height={14} aria-hidden />}
          >
            Continue to settings
          </Link>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Icon-only & disabled"
        description="The same link surface without a text label."
      >
        <div className="studio-row studio-row--center">
          <Link
            href="#link-demo"
            iconOnly
            aria-label="Open settings"
            leftIcon={<GeneralSetting width={14} height={14} aria-hidden />}
          />
          <Link
            href="#link-demo"
            iconOnly
            aria-label="Add item"
            leftIcon={<SymbolAdd width={14} height={14} aria-hidden />}
          />
          <Link href="#link-demo" disabled>
            Disabled link
          </Link>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function SegmentatorPage() {
  const [view, setView] = useState("overview");
  const [grid, setGrid] = useState("grid");
  const [tone, setTone] = useState("light");

  return (
    <PageShell
      kicker={KICKER}
      name="Segmentator"
      zh="分段器"
      description="A tactile segmented control with drag support and two visual modes."
    >
      <ShowcaseCard
        title="Nested & tiled"
        description="Default nested mode and the tiled grid mode."
      >
        <div className="studio-actions-demo">
          <SegmentatorGroup value={view} onValueChange={setView}>
            <SegmentatorItem
              value="overview"
              leftIcon={<GeneralSetting width={13} height={13} aria-hidden />}
            >
              Overview
            </SegmentatorItem>
            <SegmentatorItem
              value="activity"
              leftIcon={<SymbolAdd width={13} height={13} aria-hidden />}
            >
              Activity
            </SegmentatorItem>
            <SegmentatorItem value="settings">Settings</SegmentatorItem>
          </SegmentatorGroup>
          <SegmentatorGroup mode="tiled" value={grid} onValueChange={setGrid}>
            <SegmentatorItem value="grid">Grid</SegmentatorItem>
            <SegmentatorItem value="list">List</SegmentatorItem>
          </SegmentatorGroup>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Vertical"
        description="A vertical group for dense settings panels."
      >
        <SegmentatorGroup
          direction="vertical"
          value={tone}
          onValueChange={setTone}
        >
          <SegmentatorItem value="light">Light</SegmentatorItem>
          <SegmentatorItem value="auto">Auto</SegmentatorItem>
          <SegmentatorItem value="dark">Dark</SegmentatorItem>
        </SegmentatorGroup>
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
    >
      <ShowcaseCard
        title="Live toggles"
        description="Click the switches or their labels."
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

      <ShowcaseCard
        title="Sizes & states"
        description="Small, on, off and disabled."
      >
        <div className="studio-switch-list">
          <div className="studio-switch-row">
            <span>Regular on</span>
            <Switch defaultChecked aria-label="Regular on" />
          </div>
          <div className="studio-switch-row">
            <span>Small on</span>
            <Switch size="small" defaultChecked aria-label="Small on" />
          </div>
          <div className="studio-switch-row">
            <span>Small off</span>
            <Switch size="small" aria-label="Small off" />
          </div>
          <div className="studio-switch-row">
            <span>Disabled</span>
            <Switch defaultChecked disabled aria-label="Disabled switch" />
          </div>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

export {
  ButtonGroupPage,
  ButtonPage,
  LinkPage,
  SegmentatorPage,
  SwitchPage,
};