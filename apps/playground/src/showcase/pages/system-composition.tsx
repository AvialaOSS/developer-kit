import {
  DirectionArrowRight,
  DirectionArrowRightLight,
  iconCatalog,
  type AvialaIconProps,
} from "@aviala-design/icons";
import {
  Link,
  Scroll,
  Typeface,
  Typography,
  type TypefaceContent,
  type TypographyLevel,
} from "@aviala-design/spiral";
import type { ComponentType } from "react";
import { VariantMatrix } from "../VariantMatrix";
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
  "footnote",
];

/** Spec hints for the levels whose weight or metrics changed in v4. */
const TYPOGRAPHY_LEVEL_HINTS: Partial<Record<TypographyLevel, string>> = {
  title: "22px / 30px · Medium",
  footnote: "10px / 14px · Regular",
};

const TYPEFACE_PRESETS: TypefaceContent[] = [
  "allCustom",
  "textCaption",
  "textCaptionSubtitle",
  "textTitle",
  "textHeadline2",
  "textHeadline1",
];

const SCROLL_ROWS = Array.from({ length: 18 }, (_, index) => index + 1);
const ICON_SIZES = [16, 20, 24, 32] as const;

function ScrollRows({ count }: { count: number }) {
  return (
    <div className="studio-scroll-demo__list">
      {SCROLL_ROWS.slice(0, count).map((row) => (
        <div key={row} className="studio-scroll-demo__row">
          <span className="studio-mono">Row {row}</span>
          <span className="studio-copy">
            Scrollable content that keeps the chrome visible.
          </span>
        </div>
      ))}
    </div>
  );
}

function ScrollChips({ count }: { count: number }) {
  return (
    <div className="studio-scroll-demo__chips">
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="studio-chip">
          Item {index + 1}
        </span>
      ))}
    </div>
  );
}

function IconsPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Icons"
      zh="图标"
      description="The generated Aviala icon set — thickness, mode and size stay consistent across the system."
    >
      <ShowcaseCard
        title="Sizes × catalog sample"
        description="Twelve catalog icons at the four supported pixel sizes."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Icons — catalog icon against rendered size."
          columns={ICON_SIZES.map((size) => `${size}px`)}
          minWidth={520}
          rows={ICON_SAMPLES.map(({ name, Icon }) => ({
            label: name,
            cells: ICON_SIZES.map((size) => (
              <span
                key={size}
                className="studio-matrix__row studio-matrix__row--nowrap"
              >
                <Icon width={size} height={size} aria-hidden />
                <span className="studio-matrix__value">{size}</span>
              </span>
            )),
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Full gallery"
        description="Browse every generated icon, or run the Figma sync console."
        span="full"
        align="start"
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
        title="Presets × content"
        description="Every preset rendered with text and numeric primary lines."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Typeface — preset against primary content mode."
          columns={["text", "number"]}
          minWidth={520}
          rows={TYPEFACE_PRESETS.map((content) => ({
            label: content,
            cells: [
              <Typeface
                key="text"
                content={content}
                primary="Primary line"
                secondary="Supporting caption"
                tertiary="Tertiary caption"
              />,
              <Typeface
                key="number"
                content={content}
                primary="12,480"
                primaryContent="number"
                secondary="Supporting metric"
                tertiary="Tertiary metric"
              />,
            ],
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Numeric content"
        description="Per-line numeric styling for metrics and values."
        span="full"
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
          <Typeface
            content="textCaptionSubtitle"
            primary="1,204"
            primaryContent="number"
            secondary="3,890"
            secondaryContent="number"
            tertiary="Requests vs. cache hits"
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
      uiSdk
    >
      <ShowcaseCard
        title="Orientation × size"
        description="Vertical and horizontal tracks at the default and small scrollbar sizes."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Scroll — orientation against scrollbar size."
          columns={["vertical", "horizontal"]}
          minWidth={640}
          rows={[
            {
              label: "default size",
              cells: [
                <Scroll key="vertical" className="studio-scroll-demo__region">
                  <ScrollRows count={10} />
                </Scroll>,
                <Scroll
                  key="horizontal"
                  orientation="horizontal"
                  className="studio-scroll-demo__horizontal"
                >
                  <ScrollChips count={14} />
                </Scroll>,
              ],
            },
            {
              label: "small size",
              cells: [
                <Scroll
                  key="vertical"
                  size="small"
                  className="studio-scroll-demo__small"
                >
                  <ScrollRows count={8} />
                </Scroll>,
                <Scroll
                  key="horizontal"
                  orientation="horizontal"
                  size="small"
                  className="studio-scroll-demo__horizontal"
                >
                  <ScrollChips count={14} />
                </Scroll>,
              ],
            },
          ]}
        />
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
      description="The eight-level type scale shared by every Spiral component."
    >
      <ShowcaseCard
        title="Levels × content"
        description="Display through footnote, with text and tabular numeric content."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Typography — level against content mode."
          columns={["text", "number"]}
          minWidth={520}
          rows={TYPOGRAPHY_LEVELS.map((level) => ({
            label: level,
            hint: TYPOGRAPHY_LEVEL_HINTS[level],
            cells: [
              <Typography key="text" level={level} content="text">
                The quick brown fox jumps over the lazy dog.
              </Typography>,
              <Typography key="number" level={level} content="number">
                1234567890
              </Typography>,
            ],
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="White tone on a dark surface"
        description="The same scale inverted for dark fixtures."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Typography — white tone against content mode on a dark surface."
          columns={["text", "number"]}
          minWidth={520}
          rows={TYPOGRAPHY_LEVELS.map((level) => ({
            label: level,
            hint: TYPOGRAPHY_LEVEL_HINTS[level],
            cells: [
              <div key="text" className="studio-matrix__surface">
                <Typography level={level} content="text" tone="white">
                  Light text on a dark surface.
                </Typography>
              </div>,
              <div key="number" className="studio-matrix__surface">
                <Typography level={level} content="number" tone="white">
                  1234567890
                </Typography>
              </div>,
            ],
          }))}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

export { IconsPage, ScrollPage, TypefacePage, TypographyPage };
