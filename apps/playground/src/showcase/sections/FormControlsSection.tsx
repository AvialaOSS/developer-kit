import { GeneralSetting, SymbolAdd } from "@aviala-design/icons";
import {
  Checkbox,
  Input,
  InputGroup,
  InputGroupAddon,
  Label,
  RadioGroup,
  RadioInput,
  SegmentatorGroup,
  SegmentatorItem,
  Slider,
  Switch,
  Textarea,
} from "@aviala-design/spiral";
import { FormField } from "@aviala-design/spiral/form";
import { useId, useState, type ReactNode } from "react";
import { FormValidationDemo } from "../../FormValidationDemo";
import { SectionHeader } from "../SectionHeader";
import { ShowcaseCard } from "../ShowcaseCard";

function DemoRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="studio-demo-row">
      <div className="studio-demo-row__head">
        <span className="studio-kicker">{label}</span>
        {hint ? <span className="studio-mono">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

export function FormControlsSection() {
  const id = useId();
  const [single, setSingle] = useState([68]);
  const [range, setRange] = useState([28, 72]);
  const [big, setBig] = useState([42]);
  const [vertical, setVertical] = useState([70]);
  const [autoSave, setAutoSave] = useState(true);
  const [view, setView] = useState("overview");

  return (
    <div>
      <SectionHeader
        kicker="Information collect"
        title="Form Controls"
        description="Inputs, toggles and validation that share one token foundation and one focus language."
        meta="7 showcases"
      />

      <div className="studio-grid">
        <ShowcaseCard
          title="Slider"
          description="Single, range, large and vertical tracks with value tooltips."
          tag="Interactive"
          span="full"
          align="start"
        >
          <div className="studio-slider-grid">
            <div className="studio-slider-column">
              <DemoRow label="Single" hint={`${single[0]}%`}>
                <Slider
                  aria-label="Single value"
                  value={single}
                  onValueChange={setSingle}
                  showValueTooltip
                  formatValueTooltip={(value) => `${value}%`}
                  className="studio-fill"
                />
              </DemoRow>
              <DemoRow label="Range" hint={`${range[0]}–${range[1]}%`}>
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
              </DemoRow>
              <DemoRow label="Big" hint={`${big[0]}%`}>
                <Slider
                  aria-label="Big slider"
                  size="big"
                  value={big}
                  onValueChange={setBig}
                  className="studio-fill"
                />
              </DemoRow>
            </div>
            <div className="studio-slider-vertical">
              <span className="studio-kicker">Vertical</span>
              <div className="studio-slider-vertical__track">
                <Slider
                  aria-label="Vertical value"
                  orientation="vertical"
                  value={vertical}
                  onValueChange={setVertical}
                  style={{ height: 112 }}
                />
              </div>
              <span className="studio-mono">{vertical[0]}</span>
            </div>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Checkbox"
          description="Check, mixed, round and large states."
          tag="Stateful"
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
          title="Switch"
          description="A single on/off decision, at two sizes."
          tag="Stateful"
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
              <Label htmlFor={`${id}-sw-small`}>Small</Label>
              <Switch id={`${id}-sw-small`} size="small" defaultChecked />
            </div>
            <div className="studio-switch-row">
              <Label htmlFor={`${id}-sw-disabled`}>Disabled</Label>
              <Switch id={`${id}-sw-disabled`} defaultChecked disabled />
            </div>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Radio group"
          description="Standard rows and selectable cards."
          tag="Stateful"
        >
          <div className="studio-stack studio-stack--loose studio-fill">
            <div className="studio-field">
              <span className="studio-kicker">Standard</span>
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
              </RadioGroup>
            </div>
            <div className="studio-field">
              <span className="studio-kicker">Card</span>
              <RadioGroup defaultValue="yearly" direction="vertical">
                <RadioInput
                  value="monthly"
                  id={`${id}-plan-monthly`}
                  title="Monthly"
                  description="Pay as you go"
                  variant="card"
                />
                <RadioInput
                  value="yearly"
                  id={`${id}-plan-yearly`}
                  title="Yearly"
                  description="Save 20%"
                  variant="card"
                />
              </RadioGroup>
            </div>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Segmentator"
          description="A tactile segmented control with drag support."
          tag="Interactive"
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
            <SegmentatorGroup mode="tiled" defaultValue="grid">
              <SegmentatorItem value="grid">Grid</SegmentatorItem>
              <SegmentatorItem value="list">List</SegmentatorItem>
            </SegmentatorGroup>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Input, group & textarea"
          description="Text entry with slots and shared focus rings."
          tag="UI SDK"
          span="full"
        >
          <div className="studio-input-grid">
            <FormField
              label="Email"
              htmlFor={`${id}-email`}
              description="We never share your email."
            >
              <Input
                id={`${id}-email`}
                type="email"
                placeholder="you@example.com"
                leftIcon={
                  <GeneralSetting width={14} height={14} aria-hidden />
                }
              />
            </FormField>
            <FormField label="Amount" htmlFor={`${id}-amount`}>
              <InputGroup>
                <InputGroupAddon>$</InputGroupAddon>
                <Input
                  id={`${id}-amount`}
                  type="number"
                  placeholder="0.00"
                  className="studio-input-grow"
                />
              </InputGroup>
            </FormField>
            <div className="studio-input-grid__wide">
              <FormField
                label="Bio"
                htmlFor={`${id}-bio`}
                description="Optional. 160 characters max."
              >
                <Textarea
                  id={`${id}-bio`}
                  rows={3}
                  maxLength={160}
                  placeholder="A short introduction"
                />
              </FormField>
            </div>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Form validation"
          description="FormField + react-hook-form + zod, wired to Spiral inputs."
          tag="Zod"
          span="full"
          align="start"
        >
          <div className="studio-form-demo-shell">
            <FormValidationDemo />
          </div>
        </ShowcaseCard>
      </div>
    </div>
  );
}