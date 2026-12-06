import { SymbolAdd } from "@aviala-design/icons";
import {
  Alert,
  Button,
  Feedback,
  Loading,
  Progress,
  Slider,
  type AlertType,
  type FeedbackType,
} from "@aviala-design/spiral";
import { useState } from "react";
import { VariantMatrix } from "../VariantMatrix";
import { ShowcaseCard } from "../ShowcaseCard";
import { PageShell } from "./PageShell";

const KICKER = "响应与反馈 · Response & feedback";

const ALERT_TYPES: AlertType[] = [
  "info",
  "success",
  "warning",
  "error",
  "neutral",
];

const FEEDBACK_TYPES: FeedbackType[] = [
  "information",
  "success",
  "warning",
  "wrong",
  "normal",
];

const LOADING_LEVELS = [
  "display",
  "headline1",
  "headline2",
  "title",
  "subtitle",
  "text",
  "caption",
] as const;

function AlertPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Alert"
      zh="提示"
      description="Inline status messaging in five semantic types, with light, small and action variants."
    >
      <ShowcaseCard
        title="Types × appearance"
        description="Five semantic types on the default and light surfaces."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Alert — semantic type against appearance."
          columns={["default", "light"]}
          minWidth={640}
          rows={ALERT_TYPES.map((type) => ({
            label: type,
            cells: (["default", "light"] as const).map((appearance) => (
              <Alert
                key={appearance}
                type={type}
                appearance={appearance}
                title={`${type} alert`}
                description="Short supporting copy that explains the state."
              />
            )),
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Size × type"
        description="The compact small size drops the secondary line."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Alert — size against type."
          columns={["default", "small"]}
          minWidth={640}
          rows={ALERT_TYPES.map((type) => ({
            label: type,
            cells: (["default", "small"] as const).map((size) => (
              <Alert
                key={size}
                type={type}
                size={size}
                title={`${size} ${type}`}
                description="Secondary copy is hidden at the small size."
              />
            )),
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Dismiss & actions"
        description="Close affordance, quick action and footer actions."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Alert — interaction affordances."
          columns={["default", "not dismissible", "actions", "quick action"]}
          minWidth={760}
          rows={[
            {
              label: "info",
              cells: [
                <Alert
                  key="default"
                  type="info"
                  title="Default dismissible"
                  description="The close button is on by default."
                  onDismiss={() => undefined}
                />,
                <Alert
                  key="static"
                  type="neutral"
                  title="Not dismissible"
                  description="dismissible={false} removes the close button."
                  dismissible={false}
                />,
                <Alert
                  key="actions"
                  type="success"
                  title="Action row"
                  description="Primary and secondary footer actions."
                  showActions
                  action="Refresh"
                  secondaryAction="Later"
                />,
                <Alert
                  key="quick"
                  type="warning"
                  title="Quick action"
                  description="An inline link sits beside the copy."
                  quickAction="See what changed"
                />,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function FeedbackPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Feedback"
      zh="反馈"
      description="Page-level feedback with a larger status glyph, inline action and optional primary surface."
    >
      <ShowcaseCard
        title="Types × mode"
        description="Five semantic types on the default and primary surfaces."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Feedback — semantic type against mode."
          columns={["default", "primary"]}
          minWidth={640}
          rows={FEEDBACK_TYPES.map((type) => ({
            label: type,
            cells: (["default", "primary"] as const).map((mode) => (
              <Feedback
                key={mode}
                type={type}
                mode={mode}
                title={`${type} feedback`}
                description="Supporting copy for the current state."
              />
            )),
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Size × type"
        description="The small layout tightens the glyph and copy."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Feedback — size against type."
          columns={["default", "small"]}
          minWidth={640}
          rows={FEEDBACK_TYPES.map((type) => ({
            label: type,
            cells: (["default", "small"] as const).map((size) => (
              <Feedback
                key={size}
                type={type}
                size={size}
                title={`${size} ${type}`}
                description="Supporting copy for the current state."
              />
            )),
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Interaction"
        description="Close affordance and an inline action."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Feedback — interaction affordances."
          columns={["default", "not closable", "action"]}
          minWidth={640}
          rows={[
            {
              label: "warning",
              cells: [
                <Feedback
                  key="default"
                  type="warning"
                  title="Closable by default"
                  description="The close affordance is on by default."
                  onClose={() => undefined}
                />,
                <Feedback
                  key="static"
                  type="information"
                  title="Not closable"
                  description="showClose={false} keeps the message in place."
                  showClose={false}
                />,
                <Feedback
                  key="action"
                  type="success"
                  title="Inline action"
                  description="A single recovery action sits beside the copy."
                  action="Details"
                />,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function LoadingPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Loading"
      zh="加载"
      description="Theme-aware progress that follows the typography scale and button sizes."
    >
      <ShowcaseCard
        title="Levels × modes"
        description="Every typography level across the theme, themeText and black modes."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Loading — level against ring colour mode."
          columns={["theme", "themeText", "black"]}
          minWidth={520}
          rows={LOADING_LEVELS.map((level) => ({
            label: level,
            cells: (["theme", "themeText", "black"] as const).map((mode) => (
              <Loading key={mode} level={level} mode={mode} />
            )),
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="On a dark surface"
        description="White and inherited ring modes on the inverted tooltip surface."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Loading — light ring modes on a dark fixture surface."
          columns={["white", "inherit"]}
          minWidth={420}
          rows={LOADING_LEVELS.map((level) => ({
            label: level,
            cells: [
              <div key="white" className="studio-matrix__surface">
                <Loading level={level} mode="white" />
              </div>,
              <div
                key="inherit"
                className="studio-matrix__surface studio-matrix__surface--inherit"
              >
                <Loading level={level} mode="inherit" />
              </div>,
            ],
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="In context"
        description="Loading states inside buttons and inline rows."
        span="full"
        align="start"
      >
        <div className="studio-stack studio-fill">
          <div className="studio-row">
            <Button loading>Saving</Button>
            <Button mode="second" loading>
              Syncing
            </Button>
          </div>
          <div className="studio-row">
            <Loading mode="theme" level="text" />
            <span className="studio-copy">Fetching the latest tokens…</span>
          </div>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function ProgressPage() {
  const [value, setValue] = useState([68]);

  return (
    <PageShell
      kicker={KICKER}
      name="Progress"
      zh="进度"
      description="Bar and ring indicators with success/fail tones and an optional numeric label."
      uiSdk
    >
      <ShowcaseCard
        title="Shape × status"
        description="Bar and ring indicators in default, success and fail tones."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Progress — shape against status tone."
          columns={["bar", "ring"]}
          minWidth={520}
          rows={[
            {
              label: "default",
              cells: [
                <Progress key="bar" value={68} />,
                <Progress key="ring" shape="ring" value={68} />,
              ],
            },
            {
              label: "success",
              cells: [
                <Progress key="bar" type="success" value={100} />,
                <Progress key="ring" shape="ring" type="success" value={100} />,
              ],
            },
            {
              label: "fail",
              cells: [
                <Progress key="bar" type="fail" value={42} />,
                <Progress key="ring" shape="ring" type="fail" value={42} />,
              ],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Size × shape"
        description="Default and big indicators in both shapes."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Progress — size against shape."
          columns={["bar", "ring"]}
          minWidth={520}
          rows={[
            {
              label: "default size",
              cells: [
                <Progress key="bar" value={68} />,
                <Progress key="ring" shape="ring" value={68} />,
              ],
            },
            {
              label: "big size",
              cells: [
                <Progress key="bar" size="big" value={68} />,
                <Progress key="ring" shape="ring" size="big" value={68} />,
              ],
            },
            {
              label: "no label",
              cells: [
                <Progress key="bar" value={68} showLabel={false} />,
                <Progress
                  key="ring"
                  shape="ring"
                  value={68}
                  showLabel={false}
                />,
              ],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Values"
        description="Bar fill from empty to complete."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Progress — bar at increasing values."
          columns={["0%", "25%", "50%", "75%", "100%"]}
          minWidth={640}
          rows={[
            {
              label: "bar",
              cells: [0, 25, 50, 75, 100].map((percent) => (
                <Progress key={percent} value={percent} />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Live value"
        description="Drag the slider to update the bar and ring together."
        span="full"
        align="start"
      >
        <div className="studio-progress-live">
          <div className="studio-progress-live__controls">
            <div className="studio-demo-row__head">
              <span className="studio-kicker">Progress</span>
              <span className="studio-mono">{value[0]}%</span>
            </div>
            <Slider
              aria-label="Progress value"
              value={value}
              onValueChange={setValue}
              className="studio-fill"
            />
            <div className="studio-row">
              <Progress
                value={value[0]}
                showLabel={false}
                className="studio-fill"
              />
              <Progress value={value[0]} shape="ring" />
              <Progress value={value[0]} shape="ring" size="big" />
            </div>
          </div>
          <Button
            mode="default"
            size="small"
            leftIcon={<SymbolAdd width={12} height={12} aria-hidden />}
            onClick={() => setValue([Math.min(100, value[0] + 10)])}
          >
            Add 10%
          </Button>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

export { AlertPage, FeedbackPage, LoadingPage, ProgressPage };
