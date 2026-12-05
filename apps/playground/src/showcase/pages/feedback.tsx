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

function AlertPage() {
  const [visible, setVisible] = useState(true);

  return (
    <PageShell
      kicker={KICKER}
      name="Alert"
      zh="提示"
      description="Inline status messaging in five semantic types, with light, small and action variants."
    >
      <ShowcaseCard
        title="Semantic types"
        description="Info, success, warning, error and neutral."
        span="full"
        align="start"
      >
        <div className="studio-alert-stack">
          {ALERT_TYPES.map((type) => (
            <Alert
              key={type}
              type={type}
              title={`${type} alert`}
              description="Short supporting copy that explains the state."
            />
          ))}
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Appearance & size"
        description="Light surfaces and the compact small size."
        span="full"
        align="start"
      >
        <div className="studio-alert-stack">
          <Alert
            appearance="light"
            type="info"
            title="Light surface"
            description="A quieter fill for dense layouts."
          />
          <Alert
            size="small"
            type="success"
            title="Small alert"
            description="Secondary copy is hidden at this size."
          />
          <Alert
            size="small"
            appearance="light"
            type="warning"
            title="Small light alert"
          />
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Dismiss & actions"
        description="Close the alert or use the footer actions."
        span="full"
        align="start"
      >
        <div className="studio-alert-stack">
          {visible ? (
            <Alert
              type="info"
              title="A new version is available"
              description="Refresh to load the latest components."
              quickAction="See what changed"
              showActions
              action="Refresh"
              secondaryAction="Later"
              onDismiss={() => setVisible(false)}
            />
          ) : (
            <Alert
              type="neutral"
              title="Alert dismissed"
              description="Bring it back to keep testing the action row."
              dismissible={false}
              showActions
              action="Restore"
              onAction={() => setVisible(true)}
            />
          )}
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function FeedbackPage() {
  const [visible, setVisible] = useState(true);

  return (
    <PageShell
      kicker={KICKER}
      name="Feedback"
      zh="反馈"
      description="Page-level feedback with a larger status glyph, inline action and optional primary surface."
    >
      <ShowcaseCard
        title="Semantic types"
        description="Information, success, warning, wrong and normal."
        span="full"
        align="start"
      >
        <div className="studio-alert-stack">
          {FEEDBACK_TYPES.map((type) => (
            <Feedback
              key={type}
              type={type}
              title={`${type} feedback`}
              description="Supporting copy for the current state."
            />
          ))}
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Modes & sizes"
        description="Primary tone, small layout and action rows."
        span="full"
        align="start"
      >
        <div className="studio-alert-stack">
          <Feedback
            mode="primary"
            type="success"
            title="Primary feedback"
            description="Inverted foreground on the primary surface."
          />
          <Feedback
            size="small"
            type="information"
            title="Small feedback"
            action="Details"
          />
          {visible ? (
            <Feedback
              type="warning"
              title="Storage almost full"
              description="Free up space or upgrade the workspace."
              action="Upgrade"
              onClose={() => setVisible(false)}
            />
          ) : (
            <Feedback
              type="normal"
              title="Feedback dismissed"
              showClose={false}
              action="Restore"
              onAction={() => setVisible(true)}
            />
          )}
        </div>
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
        title="Type levels"
        description="Theme mode across every typography level."
        span="full"
      >
        <div className="studio-actions-demo">
          <div className="studio-loading-row">
            <Loading mode="theme" level="display" />
            <Loading mode="theme" level="headline1" />
            <Loading mode="theme" level="headline2" />
            <Loading mode="theme" level="title" />
            <Loading mode="theme" level="subtitle" />
            <Loading mode="theme" level="text" />
            <Loading mode="theme" level="caption" />
          </div>
          <div className="studio-loading-labels">
            <span className="studio-loading-label">
              <Loading mode="theme" level="text" /> Theme
            </span>
            <span className="studio-loading-label">
              <Loading mode="themeText" level="text" /> Theme text
            </span>
          </div>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="In context"
        description="Loading states inside buttons and inline rows."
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
    >
      <ShowcaseCard
        title="Bar values"
        description="Default, success and fail tones at different values."
        span="full"
        align="start"
      >
        <div className="studio-progress-stack">
          <div className="studio-progress-row">
            <Progress value={24} />
            <span className="studio-mono">default · 24%</span>
          </div>
          <div className="studio-progress-row">
            <Progress value={68} size="big" />
            <span className="studio-mono">big · 68%</span>
          </div>
          <div className="studio-progress-row">
            <Progress value={100} type="success" />
            <span className="studio-mono">success · 100%</span>
          </div>
          <div className="studio-progress-row">
            <Progress value={42} type="fail" />
            <span className="studio-mono">fail · 42%</span>
          </div>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Ring & live value"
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
              <Progress value={value[0]} showLabel={false} className="studio-fill" />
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