import {
  DirectionArrowLeftLight,
  DirectionArrowRightLight,
  GeneralNotification,
  GeneralSetting,
  GeneralTodoList,
  SymbolAdd,
  SymbolApps,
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
  Input,
  List,
  ListItem,
  Navigation,
  NavigationActions,
  NavigationBrand,
  NavigationBrandTitle,
  NavigationGroup,
  NavigationItem,
  NavigationItemGroup,
  NavigationItemMenu,
  NavigationItemMenuContent,
  NavigationItemMenuItem,
  NavigationItemMenuTrigger,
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
} from "@aviala-design/spiral";
import { useState, type ComponentType } from "react";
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
  { id: "intro", label: "Introduction", description: "What this page covers", indent: 0 },
  { id: "install", label: "Install", description: "Package and peer deps", indent: 1 },
  { id: "theme", label: "Theme", description: "Presets and tokens", indent: 1 },
  { id: "compose", label: "Compose", description: "Put components together", indent: 0 },
] as const;

const STEP_LABELS = ["Connect", "Configure", "Review"];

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
        title="Nested sections"
        description="Click an item to move the activated rail."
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

      <ShowcaseCard
        title="Flat list"
        description="Indent level 0 keeps the rail flush."
        align="start"
      >
        <Anchor className="studio-anchor-demo">
          {["Getting started", "Components", "Tokens", "Releases"].map(
            (label, index) => (
              <AnchorItem
                key={label}
                href={`#flat-${index}`}
                activated={active === `flat-${index}`}
                onClick={(event) => {
                  event.preventDefault();
                  setActive(`flat-${index}`);
                }}
              >
                {label}
              </AnchorItem>
            )
          )}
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
        title="Default & small"
        description="Links, separators and the current page."
      >
        <div className="studio-stack studio-fill">
          <Breadcrumb>
            <BreadcrumbItem
              href="#breadcrumb-demo"
              icon={<GeneralTodoList width={14} height={14} aria-hidden />}
            >
              Workspace
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem href="#breadcrumb-demo">Projects</BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem current>Spiral v4</BreadcrumbItem>
          </Breadcrumb>
          <Breadcrumb size="small">
            <BreadcrumbItem href="#breadcrumb-demo">Workspace</BreadcrumbItem>
            <BreadcrumbSeparator>/</BreadcrumbSeparator>
            <BreadcrumbItem href="#breadcrumb-demo">Projects</BreadcrumbItem>
            <BreadcrumbSeparator>/</BreadcrumbSeparator>
            <BreadcrumbItem current>Spiral v4</BreadcrumbItem>
          </Breadcrumb>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Collapsed path"
        description="The ellipsis opens the hidden middle items."
        align="start"
      >
        <Breadcrumb>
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
        title="Switch card"
        description="A head switch, body copy and an action footer."
        align="start"
      >
        <Card className="studio-card-demo">
          <CardHead
            slotType="switch"
            icon={<GeneralSetting aria-hidden />}
            title="Auto save"
            description="Persist changes every 30 seconds"
            switchProps={{ defaultChecked: true }}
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
      </ShowcaseCard>

      <ShowcaseCard
        title="Select card"
        description="A select-driven head with a quiet footer."
        align="start"
      >
        <Card className="studio-card-demo">
          <CardHead
            slotType="select"
            heading="Delivery"
            icon={<GeneralNotification aria-hidden />}
            title="Weekly digest"
            description="Sent every Monday at 09:00"
            select={
              <Select defaultValue="weekly">
                <SelectTrigger
                  size="regular"
                  className="studio-card-demo__select"
                  aria-label="Digest frequency"
                />
                <SelectContent portalled={false}>
                  <SelectItemGroup>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectItemGroup>
                </SelectContent>
              </Select>
            }
          />
          <CardBody>
            The digest collects activity, mentions and completed reviews into one
            message.
          </CardBody>
          <CardBottom
            slotType="switch"
            title="Pause delivery"
            description="Keep the card, stop the email"
            switchProps={{ defaultChecked: false }}
          />
        </Card>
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
        title="Settings rows"
        description="A select row, an action row and a switch row."
        align="start"
      >
        <List title="Workspace settings" className="studio-list-shell">
          <ListItem
            itemType="select"
            leading="shaped"
            title="Display mode"
            subtitle="Choose how content appears"
            select={
              <Select defaultValue="comfortable">
                <SelectTrigger
                  size="regular"
                  placeholder="Display mode"
                  leftIcon={
                    <GeneralSetting width={13} height={13} aria-hidden />
                  }
                  className="studio-fill"
                />
                <SelectContent portalled={false}>
                  <SelectItemGroup>
                    <SelectItem value="comfortable">Comfortable</SelectItem>
                    <SelectItem value="compact">Compact</SelectItem>
                  </SelectItemGroup>
                </SelectContent>
              </Select>
            }
          />
          <ListItem
            itemType="action"
            leading="default"
            title="Manage account"
            subtitle="Profile and security"
          />
          <ListItem
            itemType="switch"
            leading="none"
            title="Notifications"
            subtitle="Enable push alerts"
            switchProps={{ defaultChecked: true }}
          />
        </List>
      </ShowcaseCard>

      <ShowcaseCard
        title="Dense rows"
        description="Compact action rows with leading icons."
        align="start"
      >
        <List title="Quick actions" className="studio-list-shell">
          <ListItem
            itemType="action"
            leading="shaped"
            title="Invite members"
            subtitle="Add people to this workspace"
            icon={<UsersUser aria-hidden />}
          />
          <ListItem
            itemType="action"
            leading="shaped"
            title="Browse components"
            subtitle="Open the component gallery"
            icon={<SymbolApps aria-hidden />}
          />
          <ListItem
            itemType="switch"
            leading="shaped"
            title="Weekly digest"
            subtitle="Email summary every Monday"
            icon={<GeneralNotification aria-hidden />}
            switchProps={{ defaultChecked: false }}
          />
        </List>
      </ShowcaseCard>
    </PageShell>
  );
}

function NavigationPage() {
  const [navId, setNavId] = useState<NavId>("overview");
  const [expanded, setExpanded] = useState(true);

  return (
    <PageShell
      kicker={KICKER}
      name="Navigation"
      zh="导航"
      description="Vertical and horizontal navigation groups with an animated active rail and flyout menus."
    >
      <ShowcaseCard
        title="Vertical workspace"
        description="Brand, tab items, a flyout menu and an action group."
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
                  active={navId === item.id}
                  leftIcon={<Icon aria-hidden />}
                  href="#navigation-demo"
                  onClick={(event) => {
                    event.preventDefault();
                    setNavId(item.id);
                  }}
                >
                  {item.label}
                </NavigationItem>
              );
            })}
            <NavigationItemMenu defaultValue="projects">
              <NavigationItemMenuTrigger
                leftIcon={<SymbolApps aria-hidden />}
                rightIcon={<DirectionArrowRightLight aria-hidden />}
              >
                Projects
              </NavigationItemMenuTrigger>
              <NavigationItemMenuContent>
                <NavigationItemMenuItem value="projects">
                  All projects
                </NavigationItemMenuItem>
                <NavigationItemMenuItem value="archive">
                  Archive
                </NavigationItemMenuItem>
                <NavigationItemMenuItem value="trash">Trash</NavigationItemMenuItem>
              </NavigationItemMenuContent>
            </NavigationItemMenu>
          </NavigationGroup>
          <NavigationActions>
            <Button mode="second" size="small" leftIcon={<SymbolAdd aria-hidden />}>
              New project
            </Button>
          </NavigationActions>
        </Navigation>
      </ShowcaseCard>

      <ShowcaseCard
        title="Horizontal"
        description="The same items along the top edge, with a dividing line."
        align="start"
      >
        <Navigation
          direction="horizontal"
          background="none"
          dividingLine
          className="studio-nav-demo studio-nav-demo--horizontal"
        >
          <NavigationGroup>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavigationItem
                  key={item.id}
                  active={navId === item.id}
                  leftIcon={<Icon aria-hidden />}
                  href="#navigation-demo"
                  onClick={(event) => {
                    event.preventDefault();
                    setNavId(item.id);
                  }}
                >
                  {item.label}
                </NavigationItem>
              );
            })}
          </NavigationGroup>
        </Navigation>
      </ShowcaseCard>

      <ShowcaseCard
        title="Expandable children"
        description="Collapse the child items without unmounting them."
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
        title="Full pagehead"
        description="Breadcrumb, title, description and two actions."
        span="full"
        align="start"
      >
        <Pagehead
          className="studio-pagehead-demo"
          back={
            <Button
              mode="noBackground"
              size="small"
              iconOnly
              aria-label="Go back"
              leftIcon={<DirectionArrowLeftLight aria-hidden />}
            />
          }
          breadcrumb={
            <Breadcrumb size="small">
              <BreadcrumbItem href="#pagehead-demo">Projects</BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem current>Spiral v4</BreadcrumbItem>
            </Breadcrumb>
          }
          title="Spiral v4"
          titleLevel="title"
          description="Design system workspace for the Aviala component library."
          actions={
            <div className="studio-row">
              <Button mode="second">Share</Button>
              <Button mode="primary" leftIcon={<SymbolAdd aria-hidden />}>
                New release
              </Button>
            </div>
          }
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Compact"
        description="A title-only head for dense layouts."
        span="full"
        align="start"
      >
        <Pagehead
          className="studio-pagehead-demo"
          title="Component inventory"
          titleLevel="headline2"
          description="48 components across six categories."
          actions={<Button mode="default">Export</Button>}
        />
      </ShowcaseCard>
    </PageShell>
  );
}

function PaginationPage() {
  const [page, setPage] = useState(3);
  const [simplePage, setSimplePage] = useState(1);

  return (
    <PageShell
      kicker={KICKER}
      name="Pagination"
      zh="分页"
      description="Page controls with a jump field, page-size changer and a collapsed ellipsis menu."
    >
      <ShowcaseCard
        title="Full controls"
        description="Twelve pages with jump and page-size controls."
        span="full"
        align="start"
      >
        <div className="studio-stack studio-fill">
          <Pagination
            page={page}
            pageCount={12}
            onPageChange={setPage}
            pageSize={20}
            onPageSizeChange={() => undefined}
          />
          <p className="studio-note">Current page: {page}</p>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Pages only"
        description="Compact mode for tables and side panels."
        span="full"
        align="start"
      >
        <div className="studio-stack studio-fill">
          <Pagination
            page={simplePage}
            pageCount={6}
            onPageChange={setSimplePage}
            showJump={false}
            showSizeChanger={false}
          />
          <p className="studio-note">Current page: {simplePage}</p>
        </div>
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
        title="Horizontal"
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
                  index === step ? "In progress" : index < step ? "Complete" : "Waiting"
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

      <ShowcaseCard
        title="Vertical states"
        description="Done, warning, fail and waiting in one column."
        align="start"
      >
        <Steps direction="vertical">
          <StepsItem state="done" index={1} title="Upload" description="Complete" />
          <StepsItem
            state="warning"
            index={2}
            title="Validate"
            description="Needs review"
          />
          <StepsItem
            state="fail"
            index={3}
            title="Publish"
            description="Blocked by validation"
          />
          <StepsItem
            state="waiting"
            index={4}
            title="Notify"
            description="Waiting on publish"
          />
        </Steps>
      </ShowcaseCard>
    </PageShell>
  );
}

function TabPage() {
  const [tab, setTab] = useState("overview");
  const [cardTab, setCardTab] = useState("design");
  const [tiledTab, setTiledTab] = useState("day");

  return (
    <PageShell
      kicker={KICKER}
      name="Tab"
      zh="标签页"
      description="Section switching with an animated default indicator, card ears and a tiled mode."
    >
      <ShowcaseCard
        title="Default & card"
        description="Animated underline tabs and the card style."
        span="full"
        align="start"
      >
        <div className="studio-stack studio-fill">
          <Tab value={tab} onValueChange={setTab}>
            <TabItem
              value="overview"
              leftIcon={<GeneralTodoList aria-hidden />}
            >
              Overview
            </TabItem>
            <TabItem value="activity" leftIcon={<GeneralNotification aria-hidden />}>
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
              {tab === "overview" && "Workspace summary and recent activity."}
              {tab === "activity" && "A chronological feed of workspace events."}
              {tab === "members" && "People with access to this workspace."}
              {tab === "settings" && "Name, visibility and notification rules."}
            </Typography>
          </div>
          <Tab style="card" value={cardTab} onValueChange={setCardTab}>
            <TabItem value="design">Design</TabItem>
            <TabItem value="code">Code</TabItem>
            <TabItem value="tokens">Tokens</TabItem>
          </Tab>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Tiled"
        description="A rounded tiled switch for filters and ranges."
        align="start"
      >
        <div className="studio-stack studio-fill">
          <Tab
            style="tiled"
            background="default"
            value={tiledTab}
            onValueChange={setTiledTab}
          >
            <TabItem value="day">Day</TabItem>
            <TabItem value="week">Week</TabItem>
            <TabItem value="month">Month</TabItem>
          </Tab>
          <div className="studio-tab-panel">
            <Typography level="caption">
              Showing the {tiledTab} view.
            </Typography>
          </div>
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