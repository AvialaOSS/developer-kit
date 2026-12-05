import {
  DirectionArrowRight,
  GeneralSetting,
  SymbolAdd,
  SymbolLink,
} from "@aviala-design/icons";
import { Button, Link, Loading } from "@aviala-design/spiral";
import { SectionHeader } from "../SectionHeader";
import { ShowcaseCard } from "../ShowcaseCard";

export function ActionsSection() {
  return (
    <div>
      <SectionHeader
        kicker="Interaction"
        title="Actions"
        description="One action vocabulary across the whole system — choose weight, never re-style."
        meta="5 showcases"
      />

      <div className="studio-grid">
        <ShowcaseCard
          title="Button · modes"
          description="Five surface weights from primary to quiet."
          tag="UI SDK"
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
          title="Button · sizes"
          description="Four sizes plus a tight icon-only scale."
          tag="UI SDK"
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
          title="Button · states"
          description="Loading, disabled, rounded and composed links."
          tag="Interactive"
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
              <a href="#actions">Rendered as an anchor</a>
            </Button>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Link"
          description="Inline navigation that inherits the type scale."
          tag="UI SDK"
        >
          <div className="studio-actions-demo studio-actions-demo--snug">
            <div className="studio-row studio-row--center">
              <Link
                href="#actions"
                level="caption"
                leftIcon={<GeneralSetting width={12} height={12} aria-hidden />}
                rightIcon={<GeneralSetting width={12} height={12} aria-hidden />}
              >
                Caption link
              </Link>
              <Link
                href="#actions"
                level="text"
                mode="noBackgroundCustom"
                leftIcon={<SymbolLink width={14} height={14} aria-hidden />}
              >
                Text link
              </Link>
              <Link
                href="#actions"
                iconOnly
                aria-label="Open settings"
                leftIcon={<GeneralSetting width={14} height={14} aria-hidden />}
              />
            </div>
            <p className="studio-actions-demo__note">
              Same focus ring and icon rhythm as Button.
            </p>
          </div>
        </ShowcaseCard>

        <ShowcaseCard
          title="Loading"
          description="Theme-aware progress that follows type metrics."
          tag="State"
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
      </div>
    </div>
  );
}