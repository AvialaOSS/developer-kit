import {
  DirectionArrowLeftLight,
  GeneralNotification,
  GeneralSetting,
  GeneralTodoList,
  SymbolAdd,
  UsersUser,
  type AvialaIconProps,
} from "@aviala-design/icons";
import {
  Anchor,
  AnchorItem,
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbEllipsisItem,
  BreadcrumbItem,
  BreadcrumbSeparator,
  Button,
  Card,
  CardBody,
  CardBottom,
  CardHead,
  List,
  ListItem,
  Navigation,
  NavigationActions,
  NavigationBrand,
  NavigationBrandTitle,
  NavigationGroup,
  NavigationItem,
  NavigationItemGroup,
  Pagehead,
  Pagination,
  Select,
  SelectContent,
  SelectItem,
  SelectItemGroup,
  SelectTrigger,
  Steps,
  StepsItem,
  Tab,
  TabItem,
  Typography,
  type StepsState,
  type TabBackground,
  type TabStyle,
} from "@aviala-design/spiral";
import { useState, type ComponentType } from "react";
import { VariantMatrix } from "../VariantMatrix";
import { ShowcaseCard } from "../ShowcaseCard";
import { PageShell } from "./PageShell";

const KICKER = "结构导航 · Structure navigation";

type NavId = "overview" | "activity" | "members" | "settings";

const NAV_ITEMS: {
  id: NavId;
  label: string;
  icon: ComponentType<AvialaIconProps>;
}[] = [
  { id: "overview", label: "Overview", icon: GeneralTodoList },
  { id: "activity", label: "Activity", icon: GeneralNotification },
  { id: "members", label: "Members", icon: UsersUser },
  { id: "settings", label: "Settings", icon: GeneralSetting },
];

const ANCHOR_SECTIONS = [
  {
    id: "intro",
    label: "Introduction",
    description: "What this page covers",
    indent: 0,
  },
  {
    id: "install",
    label: "Install",
    description: "Package and peer deps",
    indent: 1,
  },
  { id: "theme", label: "Theme", description: "Presets and tokens", indent: 1 },
  {
    id: "compose",
    label: "Compose",
    description: "Put components together",
    indent: 0,
  },
] as const;

const STEP_LABELS = ["Connect", "Configure", "Review"];

const STEP_STATES: StepsState[] = [
  "default",
  "inProgress",
  "waiting",
  "done",
  "warning",
  "fail",
];

const TAB_STYLES: TabStyle[] = ["default", "card", "tiled"];
const TAB_BACKGROUNDS: TabBackground[] = ["none", "default"];

function TabSample({
  style,
  background,
  icons,
  disabled,
}: {
  style: TabStyle;
  background: TabBackground;
  icons?: boolean;
  disabled?: boolean;
}) {
  return (
    <Tab
      style={style}
      background={background}
      defaultValue="overview"
      disabled={disabled}
    >
      <TabItem
        value="overview"
        leftIcon={icons ? <GeneralTodoList aria-hidden /> : undefined}
      >
        Overview
      </TabItem>
      <TabItem
        value="activity"
        leftIcon={icons ? <GeneralNotification aria-hidden /> : undefined}
      >
        Activity
      </TabItem>
      <TabItem
        value="settings"
        leftIcon={icons ? <GeneralSetting aria-hidden /> : undefined}
      >
        Settings
      </TabItem>
    </Tab>
  );
}

function NavSample({
  direction,
  background,
  dividingLine,
}: {
  direction: "vertical" | "horizontal";
  background: "none" | "default";
  dividingLine?: boolean;
}) {
  return (
    <Navigation
      direction={direction}
      background={background}
      dividingLine={dividingLine}
      className={
        direction === "horizontal"
          ? "studio-nav-demo studio-nav-demo--horizontal"
          : "studio-nav-demo"
      }
    >
      <NavigationGroup>
        {NAV_ITEMS.slice(0, 3).map((item, index) => {
          const Icon = item.icon;
          return (
            <NavigationItem
              key={item.id}
              active={index === 0}
              leftIcon={<Icon aria-hidden />}
              href="#navigation-demo"
              onClick={(event) => event.preventDefault()}
            >
              {item.label}
            </NavigationItem>
          );
        })}
      </NavigationGroup>
    </Navigation>
  );
}

function ListSample({
  itemType,
  leading,
}: {
  itemType: "action" | "switch" | "select";
  leading: "shaped" | "default" | "none";
}) {
  return (
    <List title="Settings" className="studio-list-shell">
      <ListItem
        itemType={itemType}
        leading={leading}
        title="Display mode"
        subtitle="Choose how content appears"
        icon={<GeneralSetting aria-hidden />}
        switchProps={{ defaultChecked: true }}
        select={
          itemType === "select" ? (
            <Select defaultValue="comfortable">
              <SelectTrigger
                size="regular"
                placeholder="Display mode"
                valueText="Comfortable"
                className="studio-fill"
              />
              <SelectContent portalled={false}>
                <SelectItemGroup>
                  <SelectItem value="comfortable">Comfortable</SelectItem>
                  <SelectItem value="compact">Compact</SelectItem>
                </SelectItemGroup>
              </SelectContent>
            </Select>
          ) : undefined
        }
      />
    </List>
  );
}

function CardSample({
  slotType,
}: {
  slotType: "action" | "switch" | "select";
}) {
  return (
    <Card className="studio-card-demo">
      <CardHead
        slotType={slotType}
        icon={<GeneralSetting aria-hidden />}
        title="Auto save"
        description="Persist changes every 30 seconds"
        actionLabel={slotType === "action" ? "Manage" : undefined}
        switchProps={
          slotType === "switch" ? { defaultChecked: true } : undefined
        }
        select={
          slotType === "select" ? (
            <Select defaultValue="weekly">
              <SelectTrigger
                size="regular"
                className="studio-card-demo__select"
                aria-label="Digest frequency"
                valueText="Weekly"
              />
              <SelectContent portalled={false}>
                <SelectItemGroup>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectItemGroup>
              </SelectContent>
            </Select>
          ) : undefined
        }
      />
      <CardBody>
        Auto save keeps the workspace current without an explicit save step.
      </CardBody>
      <CardBottom
        slotType="action"
        actionLabel="Manage"
        description="Applies to every project in this workspace"
      />
    </Card>
  );
}

function BreadcrumbSample({
  size,
  variant,
}: {
  size: "default" | "small";
  variant: "current" | "icon" | "description" | "ellipsis";
}) {
  if (variant === "ellipsis") {
    return (
      <Breadcrumb size={size}>
        <BreadcrumbItem href="#breadcrumb-demo">Home</BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbEllipsis
          menu={
            <>
              <BreadcrumbEllipsisItem onClick={() => undefined}>
                Design system
              </BreadcrumbEllipsisItem>
              <BreadcrumbEllipsisItem onClick={() => undefined}>
                Components
              </BreadcrumbEllipsisItem>
              <BreadcrumbEllipsisItem onClick={() => undefined}>
                Navigation
              </BreadcrumbEllipsisItem>
            </>
          }
        />
        <BreadcrumbSeparator />
        <BreadcrumbItem current>Breadcrumb</BreadcrumbItem>
      </Breadcrumb>
    );
  }

  return (
    <Breadcrumb size={size}>
      <BreadcrumbItem
        href="#breadcrumb-demo"
        icon={
          variant === "icon" ? (
            <GeneralTodoList width={14} height={14} aria-hidden />
          ) : undefined
        }
        description={
          variant === "description" ? "Everything in this space" : undefined
        }
      >
        Workspace
      </BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem href="#breadcrumb-demo">Projects</BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem current>Spiral v4</BreadcrumbItem>
    </Breadcrumb>
  );
}

function PageheadSample({
  titleLevel,
  compact,
}: {
  titleLevel: "title" | "headline2" | "caption";
  compact?: boolean;
}) {
  return (
    <Pagehead
      className="studio-pagehead-demo"
      back={
        compact ? undefined : (
          <Button
            mode="noBackground"
            size="small"
            iconOnly
            aria-label="Go back"
            leftIcon={<DirectionArrowLeftLight aria-hidden />}
          />
        )
      }
      breadcrumb={
        compact ? undefined : (
          <Breadcrumb size="small">
            <BreadcrumbItem href="#pagehead-demo">Projects</BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem current>Spiral v4</BreadcrumbItem>
          </Breadcrumb>
        )
      }
      title="Spiral v4"
      titleLevel={titleLevel}
      description="Design system workspace for the Aviala component library."
      actions={
        compact ? undefined : (
          <div className="studio-row">
            <Button mode="second">Share</Button>
            <Button mode="primary" leftIcon={<SymbolAdd aria-hidden />}>
              New release
            </Button>
          </div>
        )
      }
    />
  );
}

function AnchorPage() {
  const [active, setActive] = useState("install");

  return (
    <PageShell
      kicker={KICKER}
      name="Anchor"
      zh="锚点"
      description="A rail-led table of contents with indent levels and an activated state."
    >
      <ShowcaseCard
        title="Indent × state"
        description="All four indent levels, with activation and description rows."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Anchor — indent level against item state."
          columns={["indent 0", "indent 1", "indent 2", "indent 3"]}
          minWidth={640}
          rows={[
            {
              label: "activated",
              cells: [0, 1, 2, 3].map((indentLevel) => (
                <Anchor key={indentLevel} className="studio-anchor-demo">
                  <AnchorItem
                    href="#anchor-demo"
                    activated
                    indentLevel={indentLevel as 0 | 1 | 2 | 3}
                    onClick={(event) => {
                      event.preventDefault();
                      setActive("anchor-demo");
                    }}
                  >
                    Section title
                  </AnchorItem>
                </Anchor>
              )),
            },
            {
              label: "inactive",
              cells: [0, 1, 2, 3].map((indentLevel) => (
                <Anchor key={indentLevel} className="studio-anchor-demo">
                  <AnchorItem
                    href="#anchor-demo"
                    indentLevel={indentLevel as 0 | 1 | 2 | 3}
                    onClick={(event) => {
                      event.preventDefault();
                      setActive("anchor-demo");
                    }}
                  >
                    Section title
                  </AnchorItem>
                </Anchor>
              )),
            },
            {
              label: "with description",
              cells: [0, 1, 2, 3].map((indentLevel) => (
                <Anchor key={indentLevel} className="studio-anchor-demo">
                  <AnchorItem
                    href="#anchor-demo"
                    activated={active === "install" && indentLevel === 1}
                    indentLevel={indentLevel as 0 | 1 | 2 | 3}
                    description="Supporting line"
                    onClick={(event) => {
                      event.preventDefault();
                      setActive("install");
                    }}
                  >
                    Section title
                  </AnchorItem>
                </Anchor>
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Nested sections"
        description="Click an item to move the activated rail."
        span="full"
        align="start"
      >
        <Anchor className="studio-anchor-demo">
          {ANCHOR_SECTIONS.map((section) => (
            <AnchorItem
              key={section.id}
              href={`#${section.id}`}
              activated={active === section.id}
              indentLevel={section.indent}
              description={section.description}
              onClick={(event) => {
                event.preventDefault();
                setActive(section.id);
              }}
            >
              {section.label}
            </AnchorItem>
          ))}
        </Anchor>
      </ShowcaseCard>
    </PageShell>
  );
}

function BreadcrumbPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Breadcrumb"
      zh="面包屑"
      description="Hierarchy at a glance, with a collapsed middle path that opens into a menu."
    >
      <ShowcaseCard
        title="Sizes × composition"
        description="Default and small crumbs with icons, descriptions and a collapsed path."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Breadcrumb — size against item composition."
          columns={["default", "small"]}
          minWidth={560}
          rows={[
            {
              label: "current page",
              cells: [
                <BreadcrumbSample
                  key="default"
                  size="default"
                  variant="current"
                />,
                <BreadcrumbSample key="small" size="small" variant="current" />,
              ],
            },
            {
              label: "with icon",
              cells: [
                <BreadcrumbSample
                  key="default"
                  size="default"
                  variant="icon"
                />,
                <BreadcrumbSample key="small" size="small" variant="icon" />,
              ],
            },
            {
              label: "with description",
              cells: [
                <BreadcrumbSample
                  key="default"
                  size="default"
                  variant="description"
                />,
                <BreadcrumbSample
                  key="small"
                  size="small"
                  variant="description"
                />,
              ],
            },
            {
              label: "collapsed path",
              cells: [
                <BreadcrumbSample
                  key="default"
                  size="default"
                  variant="ellipsis"
                />,
                <BreadcrumbSample
                  key="small"
                  size="small"
                  variant="ellipsis"
                />,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function CardPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Card"
      zh="卡片"
      description="A composed surface with head, body and bottom slots for settings and summaries."
    >
      <ShowcaseCard
        title="Head slot types"
        description="Action, switch and select heads over the same body and footer."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Card — head slot type."
          columns={["action", "switch", "select"]}
          minWidth={760}
          rows={[
            {
              label: "composed card",
              cells: [
                <CardSample key="action" slotType="action" />,
                <CardSample key="switch" slotType="switch" />,
                <CardSample key="select" slotType="select" />,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function ListPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="List"
      zh="列表"
      description="Select, action and switch rows with shaped leading icons."
    >
      <ShowcaseCard
        title="Item type × leading"
        description="Every row type across the shaped, default and none leading modes."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="List — item type against leading icon mode."
          columns={["leading=shaped", "leading=default", "leading=none"]}
          minWidth={760}
          rows={(["action", "switch", "select"] as const).map((itemType) => ({
            label: itemType,
            cells: (["shaped", "default", "none"] as const).map((leading) => (
              <ListSample key={leading} itemType={itemType} leading={leading} />
            )),
          }))}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function NavigationPage() {
  const [expanded, setExpanded] = useState(true);

  return (
    <PageShell
      kicker={KICKER}
      name="Navigation"
      zh="导航"
      description="Vertical and horizontal navigation groups with an animated active rail and flyout menus."
      uiSdk
    >
      <ShowcaseCard
        title="Direction × surface"
        description="Vertical and horizontal groups, backgrounds and the dividing line."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Navigation — direction against surface treatment."
          columns={["vertical", "horizontal"]}
          minWidth={640}
          rows={[
            {
              label: "background=default",
              cells: [
                <NavSample
                  key="vertical"
                  direction="vertical"
                  background="default"
                />,
                <NavSample
                  key="horizontal"
                  direction="horizontal"
                  background="default"
                />,
              ],
            },
            {
              label: "background=none",
              cells: [
                <NavSample
                  key="vertical"
                  direction="vertical"
                  background="none"
                />,
                <NavSample
                  key="horizontal"
                  direction="horizontal"
                  background="none"
                />,
              ],
            },
            {
              label: "dividingLine",
              cells: [
                <NavSample
                  key="vertical"
                  direction="vertical"
                  background="none"
                  dividingLine
                />,
                <NavSample
                  key="horizontal"
                  direction="horizontal"
                  background="none"
                  dividingLine
                />,
              ],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Brand, menu & actions"
        description="A full vertical workspace navigation."
        span="full"
        align="start"
      >
        <Navigation
          direction="vertical"
          background="default"
          className="studio-nav-demo"
        >
          <NavigationBrand>
            <NavigationBrandTitle
              href="#navigation-demo"
              onClick={(event) => event.preventDefault()}
            >
              Spiral
            </NavigationBrandTitle>
          </NavigationBrand>
          <NavigationGroup>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavigationItem
                  key={item.id}
                  active={item.id === "overview"}
                  leftIcon={<Icon aria-hidden />}
                  href="#navigation-demo"
                  onClick={(event) => event.preventDefault()}
                >
                  {item.label}
                </NavigationItem>
              );
            })}
          </NavigationGroup>
          <NavigationActions>
            <Button
              mode="second"
              size="small"
              leftIcon={<SymbolAdd aria-hidden />}
            >
              New project
            </Button>
          </NavigationActions>
        </Navigation>
      </ShowcaseCard>

      <ShowcaseCard
        title="Expandable children"
        description="Collapse the child items without unmounting them."
        span="full"
        align="start"
      >
        <div className="studio-stack studio-fill">
          <Button
            mode="default"
            size="small"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "Collapse group" : "Expand group"}
          </Button>
          <Navigation direction="vertical" background="none">
            <NavigationGroup>
              <NavigationItem
                active
                leftIcon={<GeneralTodoList aria-hidden />}
                href="#navigation-demo"
                onClick={(event) => event.preventDefault()}
              >
                Workspace
              </NavigationItem>
              <NavigationItemGroup expanded={expanded}>
                <NavigationItem
                  itemType="child"
                  leftIcon={<UsersUser aria-hidden />}
                  href="#navigation-demo"
                  onClick={(event) => event.preventDefault()}
                >
                  Members
                </NavigationItem>
                <NavigationItem
                  itemType="child"
                  leftIcon={<GeneralSetting aria-hidden />}
                  href="#navigation-demo"
                  onClick={(event) => event.preventDefault()}
                >
                  Settings
                </NavigationItem>
              </NavigationItemGroup>
            </NavigationGroup>
          </Navigation>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function PageheadPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Pagehead"
      zh="页头"
      description="A page-level heading block with breadcrumb, back control, description and actions."
    >
      <ShowcaseCard
        title="Title levels"
        description="The title scale inside a full pagehead."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Pagehead — title level."
          columns={["title", "headline2", "caption"]}
          minWidth={720}
          rows={[
            {
              label: "full pagehead",
              cells: (["title", "headline2", "caption"] as const).map(
                (titleLevel) => (
                  <PageheadSample key={titleLevel} titleLevel={titleLevel} />
                )
              ),
            },
            {
              label: "compact",
              hint: "title, description, actions",
              cells: (["title", "headline2", "caption"] as const).map(
                (titleLevel) => (
                  <PageheadSample
                    key={titleLevel}
                    titleLevel={titleLevel}
                    compact
                  />
                )
              ),
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function PaginationPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Pagination"
      zh="分页"
      description="Page controls with a jump field, page-size changer and a collapsed ellipsis menu."
    >
      <ShowcaseCard
        title="Control combinations"
        description="Full controls, pages only, jump only and page-size only."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Pagination — jump and page-size affordances."
          columns={["full controls", "pages only", "jump only", "size only"]}
          minWidth={760}
          rows={[
            {
              label: "12 pages",
              cells: [
                <Pagination
                  key="full"
                  pageCount={12}
                  defaultPage={3}
                  pageSize={20}
                  onPageChange={() => undefined}
                  onPageSizeChange={() => undefined}
                />,
                <Pagination
                  key="pages"
                  pageCount={6}
                  defaultPage={2}
                  showJump={false}
                  showSizeChanger={false}
                />,
                <Pagination
                  key="jump"
                  pageCount={12}
                  defaultPage={3}
                  showSizeChanger={false}
                />,
                <Pagination
                  key="size"
                  pageCount={12}
                  defaultPage={3}
                  showJump={false}
                  onPageSizeChange={() => undefined}
                />,
              ],
            },
          ]}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function StepsPage() {
  const [step, setStep] = useState(1);

  const stateFor = (index: number): StepsState => {
    if (index < step) return "done";
    if (index === step) return "inProgress";
    return "default";
  };

  return (
    <PageShell
      kicker={KICKER}
      name="Steps"
      zh="步骤条"
      description="Progress through a sequence with done, current, waiting, warning and fail states."
    >
      <ShowcaseCard
        title="Direction × state"
        description="Every step state in horizontal and vertical orientation."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Steps — direction against step state."
          columns={STEP_STATES}
          minWidth={760}
          rows={[
            {
              label: "horizontal",
              cells: STEP_STATES.map((state) => (
                <Steps key={state} direction="horizontal">
                  <StepsItem
                    state={state}
                    index={1}
                    title={state}
                    description="Step caption"
                  />
                </Steps>
              )),
            },
            {
              label: "vertical",
              cells: STEP_STATES.map((state) => (
                <Steps key={state} direction="vertical">
                  <StepsItem
                    state={state}
                    index={1}
                    title={state}
                    description="Step caption"
                  />
                </Steps>
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Live sequence"
        description="Advance the flow and watch each step resolve."
        span="full"
        align="start"
      >
        <div className="studio-stack studio-fill">
          <Steps direction="horizontal">
            {STEP_LABELS.map((label, index) => (
              <StepsItem
                key={label}
                state={stateFor(index)}
                index={index + 1}
                title={label}
                description={
                  index === step
                    ? "In progress"
                    : index < step
                      ? "Complete"
                      : "Waiting"
                }
              />
            ))}
          </Steps>
          <div className="studio-row">
            <Button
              mode="default"
              size="small"
              onClick={() => setStep((value) => Math.max(0, value - 1))}
              disabled={step === 0}
            >
              Back
            </Button>
            <Button
              mode="primary"
              size="small"
              onClick={() =>
                setStep((value) =>
                  value >= STEP_LABELS.length ? 0 : value + 1
                )
              }
            >
              {step >= STEP_LABELS.length ? "Restart" : "Next"}
            </Button>
          </div>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function TabPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Tab"
      zh="标签页"
      description="Section switching with an animated default indicator, card ears and a tiled mode."
      uiSdk
    >
      <ShowcaseCard
        title="Style × background"
        description="Default, card and tiled tabs on both backgrounds."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Tab — style against background."
          columns={TAB_STYLES}
          minWidth={640}
          rows={TAB_BACKGROUNDS.map((background) => ({
            label: `background=${background}`,
            cells: TAB_STYLES.map((style) => (
              <TabSample key={style} style={style} background={background} />
            )),
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Icons & disabled"
        description="Leading icons on every style and a disabled tab set."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Tab — icon slots and disabled state against style."
          columns={TAB_STYLES}
          minWidth={640}
          rows={[
            {
              label: "with icons",
              cells: TAB_STYLES.map((style) => (
                <TabSample
                  key={style}
                  style={style}
                  background="default"
                  icons
                />
              )),
            },
            {
              label: "disabled",
              cells: TAB_STYLES.map((style) => (
                <TabSample
                  key={style}
                  style={style}
                  background="default"
                  disabled
                />
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Panel composition"
        description="A tab set paired with its content panel."
        span="full"
        align="start"
      >
        <div className="studio-stack studio-fill">
          <Tab style="default" defaultValue="overview">
            <TabItem
              value="overview"
              leftIcon={<GeneralTodoList aria-hidden />}
            >
              Overview
            </TabItem>
            <TabItem
              value="activity"
              leftIcon={<GeneralNotification aria-hidden />}
            >
              Activity
            </TabItem>
            <TabItem value="members" leftIcon={<UsersUser aria-hidden />}>
              Members
            </TabItem>
            <TabItem value="settings" leftIcon={<GeneralSetting aria-hidden />}>
              Settings
            </TabItem>
          </Tab>
          <div className="studio-tab-panel">
            <Typography level="text">
              Workspace summary and recent activity.
            </Typography>
          </div>
          <Tab style="tiled" background="default" defaultValue="day">
            <TabItem value="day">Day</TabItem>
            <TabItem value="week">Week</TabItem>
            <TabItem value="month">Month</TabItem>
          </Tab>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

export {
  AnchorPage,
  BreadcrumbPage,
  CardPage,
  ListPage,
  NavigationPage,
  PageheadPage,
  PaginationPage,
  StepsPage,
  TabPage,
};
