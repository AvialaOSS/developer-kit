import {
  DirectionArrowRight,
  DirectionArrowRightLight,
  GeneralCard,
  GeneralNotification,
  GeneralSearch,
  GeneralSetting,
  GeneralTodoList,
  SymbolAdd,
  SymbolApps,
  SymbolInfinite,
  SymbolInformationCircle,
  TimeAndDateDate,
  UsersUser,
  iconCatalog,
  type AvialaIconProps,
} from "@aviala-design/icons";
import {
  Link,
  Scroll,
  Typeface,
  Typography,
  type TypographyLevel,
} from "@aviala-design/spiral";
import { useState, type ComponentType } from "react";
import { ShowcaseCard } from "../ShowcaseCard";
import { PageShell } from "./PageShell";

const KICKER = "系统组合 · System composition";

const ICON_NAMES = [
  "GeneralSetting",
  "GeneralSearch",
  "GeneralCard",
  "GeneralNotification",
  "GeneralTodoList",
  "SymbolAdd",
  "SymbolApps",
  "SymbolInfinite",
  "SymbolInformationCircle",
  "TimeAndDateDate",
  "UsersUser",
  "DirectionArrowRight",
];

const ICON_SAMPLES = ICON_NAMES.reduce<
  { name: string; Icon: ComponentType<AvialaIconProps> }[]
>((samples, name) => {
  const entry = iconCatalog.find((item) => item.name === name);
  if (entry) samples.push({ name: entry.name, Icon: entry.component });
  return samples;
}, []);

const TYPOGRAPHY_LEVELS: TypographyLevel[] = [
  "display",
  "headline1",
  "headline2",
  "title",
  "subtitle",
  "text",
  "caption",
];

const SCROLL_ROWS = Array.from({ length: 18 }, (_, index) => index + 1);

function IconsPage() {
  const [size, setSize] = useState(20);

  return (
    <PageShell
      kicker={KICKER}
      name="Icons"
      zh="图标"
      description="The generated Aviala icon set — thickness, mode and size stay consistent across the system."
    >
      <ShowcaseCard
        title="Catalog sample"
        description="Twelve catalog icons rendered at the selected size."
        span="full"
      >
        <div className="studio-stack studio-fill">
          <div className="studio-row studio-row--center">
            {[16, 20, 24, 32].map((option) => (
              <button
                key={option}
                type="button"
                className="studio-segmented__button"
                data-active={size === option ? "true" : undefined}
                aria-pressed={size === option}
                onClick={() => setSize(option)}
              >
                {option}px
              </button>
            ))}
          </div>
          <div className="studio-icon-grid">
            {ICON_SAMPLES.map(({ name, Icon }) => (
              <div key={name} className="studio-icon-cell">
                <Icon width={size} height={size} aria-hidden />
                <span className="studio-mono">{name}</span>
              </div>
            ))}
          </div>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Full gallery"
        description="Browse every generated icon, or run the Figma sync console."
      >
        <div className="studio-stack studio-fill">
          <p className="studio-copy">
            {iconCatalog.length} generated icons with live thickness and mode
            previews.
          </p>
          <div className="studio-link-row">
            <Link
              href="/icons"
              level="text"
              mode="noBackgroundCustom"
              rightIcon={
                <DirectionArrowRight width={13} height={13} aria-hidden />
              }
            >
              Open icon gallery
            </Link>
            <Link
              href="/icon-sync"
              level="text"
              mode="noBackgroundCustom"
              rightIcon={
                <DirectionArrowRightLight width={13} height={13} aria-hidden />
              }
            >
              Open sync console
            </Link>
          </div>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function TypefacePage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Typeface"
      zh="字体组合"
      description="Preset line combinations that keep primary and secondary copy on the same scale."
    >
      <ShowcaseCard
        title="Presets"
        description="Caption, title and headline pairings."
        span="full"
        align="start"
      >
        <div className="studio-typeface-stack">
          <Typeface
            content="textCaption"
            primary="Primary line"
            secondary="Secondary caption"
          />
          <Typeface
            content="textCaptionSubtitle"
            primary="Subtitle"
            secondary="Body line"
            tertiary="Caption line"
          />
          <Typeface
            content="textTitle"
            primary="Title preset"
            secondary="Supporting description"
          />
          <Typeface
            content="textHeadline2"
            primary="Headline 2"
            secondary="Supporting description"
          />
          <Typeface
            content="textHeadline1"
            primary="Headline 1"
            secondary="Supporting description"
          />
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Numeric content"
        description="Per-line numeric styling for metrics and values."
        align="start"
      >
        <div className="studio-typeface-stack">
          <Typeface
            content="textTitle"
            primary="12,480"
            primaryContent="number"
            secondary="Monthly active users"
          />
          <Typeface
            content="textHeadline2"
            primary="98.6%"
            primaryContent="number"
            secondary="Uptime this quarter"
          />
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function ScrollPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Scroll"
      zh="滚动条"
      description="Scrollable regions with the Aviala thumb and track chrome, in both orientations."
    >
      <ShowcaseCard
        title="Vertical"
        description="A bounded list with the default and small scrollbar."
        align="start"
      >
        <div className="studio-scroll-demo">
          <Scroll className="studio-scroll-demo__region">
            <div className="studio-scroll-demo__list">
              {SCROLL_ROWS.map((row) => (
                <div key={row} className="studio-scroll-demo__row">
                  <span className="studio-mono">Row {row}</span>
                  <span className="studio-copy">
                    Scrollable content that keeps the chrome visible.
                  </span>
                </div>
              ))}
            </div>
          </Scroll>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Horizontal & small"
        description="A horizontal track and the compact scrollbar size."
        align="start"
      >
        <div className="studio-stack studio-fill">
          <Scroll
            orientation="horizontal"
            className="studio-scroll-demo__horizontal"
          >
            <div className="studio-scroll-demo__chips">
              {Array.from({ length: 14 }, (_, index) => (
                <span key={index} className="studio-chip">
                  Item {index + 1}
                </span>
              ))}
            </div>
          </Scroll>
          <Scroll size="small" className="studio-scroll-demo__small">
            <div className="studio-scroll-demo__list">
              {SCROLL_ROWS.slice(0, 8).map((row) => (
                <div key={row} className="studio-scroll-demo__row studio-scroll-demo__row--tight">
                  <span className="studio-mono">Compact row {row}</span>
                </div>
              ))}
            </div>
          </Scroll>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function TypographyPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Typography"
      zh="排版"
      description="The seven-level type scale shared by every Spiral component."
    >
      <ShowcaseCard
        title="Scale"
        description="Display through caption, each with its own line height."
        span="full"
        align="start"
      >
        <div className="studio-typography-specimen">
          {TYPOGRAPHY_LEVELS.map((level) => (
            <div key={level} className="studio-typography-row">
              <span className="studio-kicker">{level}</span>
              <Typography level={level}>
                The quick brown fox jumps over the lazy dog.
              </Typography>
            </div>
          ))}
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Content modes"
        description="Numeric content uses tabular figures; white tone inverts on dark surfaces."
        align="start"
      >
        <div className="studio-stack studio-fill">
          <div className="studio-typography-pair">
            <Typography level="text" content="text">
              Text · 1234567890
            </Typography>
            <Typography level="text" content="number">
              Number · 1234567890
            </Typography>
          </div>
          <div className="studio-typography-inverse">
            <Typography level="headline2" tone="white">
              White tone on an inverted surface
            </Typography>
            <Typography level="caption" tone="white">
              Captions inherit the same tone.
            </Typography>
          </div>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

export { IconsPage, ScrollPage, TypefacePage, TypographyPage };