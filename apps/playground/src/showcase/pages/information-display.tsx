import {
  DirectionArrowRight,
  GeneralSetting,
  SymbolInformationCircle,
  UsersUser,
} from "@aviala-design/icons";
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeaderText,
  DrawerTrigger,
  HoverPopover,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeaderText,
  ModalTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ResponsiveTooltip,
  Table,
  TableCell,
  TableHead,
  TableRow,
  Tag,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  Video,
  type AvatarLevel,
} from "@aviala-design/spiral";
import { useState } from "react";
import { ModelManagementModalDemo } from "../../ModelManagementModalDemo";
import { ShowcaseCard } from "../ShowcaseCard";
import { PageShell } from "./PageShell";

const KICKER = "信息展示 · Information display";
const AVATAR_URL = "https://i.pravatar.cc/96?img=12";

const AVATAR_LEVELS: AvatarLevel[] = [
  "display",
  "headline1",
  "headline2",
  "title",
  "subtitle",
  "text",
];

const BADGE_STYLES = [
  "theme",
  "info",
  "fail",
  "warning",
  "success",
  "normal",
] as const;

const TOOLTIP_SIDES = ["top", "right", "bottom", "left"] as const;
const DRAWER_SIDES = ["right", "left", "bottom"] as const;

const TABLE_ROWS = [
  {
    id: "alex",
    name: "Alex Chen",
    role: "Design lead",
    status: "Active",
    tint: "success" as const,
  },
  {
    id: "sam",
    name: "Sam Rivera",
    role: "Frontend",
    status: "Invited",
    tint: "info" as const,
  },
  {
    id: "jordan",
    name: "Jordan Lee",
    role: "Research",
    status: "Paused",
    tint: "warning" as const,
  },
];

const INITIAL_TAGS = [
  { id: "design", label: "Design" },
  { id: "engineering", label: "Engineering" },
  { id: "research", label: "Research" },
];

function AvatarPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Avatar"
      zh="头像"
      description="Identity at a glance — initials, icons and photos on the same type-aware scale."
      uiSdk
    >
      <ShowcaseCard
        title="Content variants"
        description="Text, picture and icon avatars share one surface."
      >
        <div className="studio-avatar-row">
          <div className="studio-avatar-item">
            <Avatar level="display">AC</Avatar>
            <span className="studio-mono">text</span>
          </div>
          <div className="studio-avatar-item">
            <Avatar
              level="display"
              content="icon"
              icon={<UsersUser aria-hidden />}
            />
            <span className="studio-mono">icon</span>
          </div>
          <div className="studio-avatar-item">
            <Avatar
              level="display"
              content="picture"
              src={AVATAR_URL}
              alt="Portrait of Alex Chen"
            />
            <span className="studio-mono">picture</span>
          </div>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Levels"
        description="Six sizes that follow the typography scale."
      >
        <div className="studio-avatar-row studio-avatar-row--levels">
          {AVATAR_LEVELS.map((level) => (
            <div key={level} className="studio-avatar-item">
              <Avatar level={level}>SP</Avatar>
              <span className="studio-mono">{level}</span>
            </div>
          ))}
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function BadgePage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Badge"
      zh="徽章"
      description="Compact status chips in six semantic tints, with filled and light surfaces."
      uiSdk
    >
      <ShowcaseCard
        title="Semantic styles"
        description="Theme, info, fail, warning, success and neutral."
      >
        <div className="studio-tag-row">
          {BADGE_STYLES.map((style) => (
            <Badge key={style} style={style}>
              {style}
            </Badge>
          ))}
        </div>
        <div className="studio-tag-row">
          {BADGE_STYLES.map((style) => (
            <Badge key={style} style={style} primary>
              {style}
            </Badge>
          ))}
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Levels & icons"
        description="Caption and text sizes with leading or trailing glyphs."
      >
        <div className="studio-tag-row">
          <Badge level="caption">Caption</Badge>
          <Badge level="text">Text</Badge>
          <Badge
            style="success"
            leftIcon={<SymbolInformationCircle aria-hidden />}
          >
            Verified
          </Badge>
          <Badge
            style="warning"
            rightIcon={<DirectionArrowRight aria-hidden />}
          >
            Pending
          </Badge>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function ModalPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Modal"
      zh="模态框"
      description="A focused dialog surface with composed header, body and footer slots."
      uiSdk
    >
      <ShowcaseCard
        title="Composed dialog"
        description="Header text, body copy and a paired action footer."
      >
        <Modal>
          <ModalTrigger asChild>
            <Button mode="default">Open modal</Button>
          </ModalTrigger>
          <ModalContent>
            <ModalHeaderText
              showIcon
              icon={
                <SymbolInformationCircle
                  thickness="Regular"
                  mode="fill"
                  aria-hidden
                />
              }
              title="Confirm changes"
              description="This action updates the shared workspace."
            />
            <ModalBody
              layout="text"
              title="Before you continue"
              description="Composed headers, body slots and footers share the same modal tokens."
            />
            <ModalFooter>
              <Button mode="second">Cancel</Button>
              <Button mode="primary">Confirm</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </ShowcaseCard>

      <ShowcaseCard
        title="Product-scale shell"
        description="Navigation, cards and cascaders composed inside a large modal."
        align="start"
      >
        <div className="studio-picker-stack">
          <ModelManagementModalDemo />
          <p className="studio-overlay-note">
            Modal, Navigation, Card and Cascader stay on one theme inside the
            shell.
          </p>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function DrawerPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Drawer"
      zh="抽屉"
      description="Edge-anchored sheets for supporting flows, with the same composed slots as Modal."
      uiSdk
    >
      <ShowcaseCard
        title="Placements"
        description="Right, left and bottom sheets."
      >
        <div className="studio-row studio-row--center">
          {DRAWER_SIDES.map((position) => (
            <Drawer key={position}>
              <DrawerTrigger asChild>
                <Button mode="default" className="studio-capitalize">
                  {position}
                </Button>
              </DrawerTrigger>
              <DrawerContent position={position}>
                <DrawerHeaderText
                  showIcon
                  icon={
                    <SymbolInformationCircle
                      thickness="Regular"
                      mode="fill"
                      aria-hidden
                    />
                  }
                  title={`${position} drawer`}
                  description="Supporting caption in the header."
                />
                <DrawerBody
                  layout="text"
                  title="Section title"
                  description="Body copy for the drawer."
                />
                <DrawerFooter>
                  <Button mode="second">Cancel</Button>
                  <Button mode="primary">Confirm</Button>
                </DrawerFooter>
              </DrawerContent>
            </Drawer>
          ))}
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Composed sheet"
        description="Header, body and footer keep their rhythm on narrow surfaces."
      >
        <Drawer>
          <DrawerTrigger asChild>
            <Button mode="primary">Open drawer</Button>
          </DrawerTrigger>
          <DrawerContent position="right">
            <DrawerHeaderText
              title="Workspace settings"
              description="Three sections, one surface."
            />
            <DrawerBody
              layout="text"
              title="Members"
              description="Invite teammates and manage their access."
            />
            <DrawerBody
              layout="text"
              title="Billing"
              description="Review seats, invoices and payment method."
            />
            <DrawerFooter>
              <Button mode="second">Cancel</Button>
              <Button mode="primary">Save changes</Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </ShowcaseCard>
    </PageShell>
  );
}

function PopoverPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Popover"
      zh="弹出层"
      description="Rich content on a floating surface, plus the hover-intent variant for previews."
      uiSdk
    >
      <ShowcaseCard
        title="Appearances"
        description="Neutral, primary and tooltip skins with an optional arrow."
      >
        <div className="studio-row studio-row--center">
          <Popover>
            <PopoverTrigger asChild>
              <Button mode="default">Neutral</Button>
            </PopoverTrigger>
            <PopoverContent showArrow className="studio-popover-sm">
              Rich content panel with the same surface as the Select menu.
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button mode="default">Primary</Button>
            </PopoverTrigger>
            <PopoverContent appearance="primary" showArrow>
              Primary surface with foreground-on-primary text.
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button mode="default">Tooltip</Button>
            </PopoverTrigger>
            <PopoverContent appearance="tooltip" showArrow>
              Tooltip skin, popover interaction.
            </PopoverContent>
          </Popover>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="HoverPopover"
        description="Hover intent on desktop, tap on touch, with interactive content."
      >
        <HoverPopover
          content={
            <div className="studio-hover-preview">
              <p className="studio-hover-preview__copy">
                Rich preview with interactive content.
              </p>
              <div className="studio-hover-preview__actions">
                <Button mode="primary" size="small">
                  Action
                </Button>
                <Button mode="second" size="small">
                  Cancel
                </Button>
              </div>
            </div>
          }
        >
          <Button mode="default">Hover me</Button>
        </HoverPopover>
      </ShowcaseCard>
    </PageShell>
  );
}

function TablePage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Table"
      zh="表格"
      description="Dense rows composed from table cells — text, people, badges, switches and actions."
      uiSdk
    >
      <ShowcaseCard
        title="People & status"
        description="People cells, status badges and a selectable header."
        span="full"
        align="start"
      >
        <div className="studio-table-demo">
          <Table stickyHeader>
            <TableRow header>
              <TableHead
                content="checkbox"
                checkboxProps={{ "aria-label": "Select all rows" }}
              />
              <TableHead>Member</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
            {TABLE_ROWS.map((row) => (
              <TableRow key={row.id}>
                <TableCell
                  content="checkbox"
                  checkboxProps={{ "aria-label": `Select ${row.name}` }}
                />
                <TableCell
                  content="people"
                  text={row.name}
                  caption={row.role}
                  people={
                    <Avatar level="text" content="icon" icon={<UsersUser />} />
                  }
                />
                <TableCell content="text" text={row.role} />
                <TableCell
                  content="badge"
                  badge={
                    <Badge style={row.tint} level="caption">
                      {row.status}
                    </Badge>
                  }
                />
              </TableRow>
            ))}
          </Table>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Rich cells"
        description="Icon, switch and trailing action cells."
        span="full"
        align="start"
      >
        <div className="studio-table-demo">
          <Table>
            <TableRow header>
              <TableHead leftIcon={<GeneralSetting aria-hidden />}>
                Setting
              </TableHead>
              <TableHead>Value</TableHead>
              <TableHead>Enabled</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
            <TableRow>
              <TableCell
                content="icon+text"
                icon={<GeneralSetting aria-hidden />}
                text="Auto save"
                caption="Every 30 seconds"
              />
              <TableCell content="text" text="Workspace" />
              <TableCell
                content="switch"
                switchProps={{ defaultChecked: true, "aria-label": "Auto save" }}
              />
              <TableCell
                content="action"
                actions={
                  <Button
                    mode="noBackground"
                    size="small"
                    iconOnly
                    aria-label="Open auto save settings"
                    leftIcon={<DirectionArrowRight aria-hidden />}
                  />
                }
              />
            </TableRow>
            <TableRow>
              <TableCell
                content="icon+text"
                icon={<SymbolInformationCircle aria-hidden />}
                text="Notifications"
                caption="Desktop and email"
              />
              <TableCell content="text" text="All activity" />
              <TableCell
                content="switch"
                switchProps={{
                  defaultChecked: false,
                  "aria-label": "Notifications",
                }}
              />
              <TableCell
                content="action"
                actions={
                  <Button
                    mode="noBackground"
                    size="small"
                    iconOnly
                    aria-label="Open notification settings"
                    leftIcon={<DirectionArrowRight aria-hidden />}
                  />
                }
              />
            </TableRow>
          </Table>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function TagPage() {
  const [tags, setTags] = useState(INITIAL_TAGS);

  return (
    <PageShell
      kicker={KICKER}
      name="Tag"
      zh="标签"
      description="Warm, dismissible labels — including people tags with an avatar prefix."
      uiSdk
    >
      <ShowcaseCard
        title="Dismissible"
        description="Close a tag and it leaves the row. Add one back below."
      >
        <div className="studio-stack studio-fill studio-stack--tight">
          <div className="studio-tag-row">
            {tags.map((tag) => (
              <Tag
                key={tag.id}
                closable
                onClose={() =>
                  setTags((current) =>
                    current.filter((item) => item.id !== tag.id)
                  )
                }
              >
                {tag.label}
              </Tag>
            ))}
            {tags.length === 0 ? (
              <span className="studio-note">No tags left.</span>
            ) : null}
          </div>
          <Button
            mode="default"
            size="small"
            onClick={() => setTags(INITIAL_TAGS)}
            disabled={tags.length === INITIAL_TAGS.length}
          >
            Reset tags
          </Button>
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="People & icons"
        description="Avatar prefixes, leading icons and the larger text level."
      >
        <div className="studio-tag-row">
          <Tag content="people" avatarText="AC">
            Alex Chen
          </Tag>
          <Tag content="people" avatarSrc={AVATAR_URL}>
            Sam Rivera
          </Tag>
          <Tag leftIcon={<GeneralSetting aria-hidden />}>Settings</Tag>
          <Tag level="text" rightIcon={<DirectionArrowRight aria-hidden />}>
            Text level
          </Tag>
          <Tag disabled>Disabled</Tag>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function TooltipPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Tooltip"
      zh="工具提示"
      description="Short, inverted hints with placement control, plus the touch-friendly ResponsiveTooltip."
      uiSdk
    >
      <ShowcaseCard
        title="Placements"
        description="Four sides on the inverted caption surface."
      >
        <div className="studio-row studio-row--center">
          {TOOLTIP_SIDES.map((side) => (
            <Tooltip key={side}>
              <TooltipTrigger asChild>
                <Button mode="second" size="small">
                  {side}
                </Button>
              </TooltipTrigger>
              <TooltipContent side={side}>Tooltip on {side}</TooltipContent>
            </Tooltip>
          ))}
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="ResponsiveTooltip"
        description="Hover on desktop, long-press on touch — same skin on both."
      >
        <div className="studio-row studio-row--center">
          <ResponsiveTooltip content="Long-press me on a phone">
            <Button mode="default">Responsive</Button>
          </ResponsiveTooltip>
          <ResponsiveTooltip content="Aligned to the start" align="start">
            <Button mode="default">Align start</Button>
          </ResponsiveTooltip>
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

function VideoPage() {
  return (
    <PageShell
      kicker={KICKER}
      name="Video"
      zh="视频"
      description="A themed media stage with its own control bar, playback rate and fit controls."
      uiSdk
    >
      <ShowcaseCard
        title="Default appearance"
        description="Stacked control bar under the stage."
        span="full"
        align="start"
      >
        <div className="studio-video-shell">
          <Video
            src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
            preload="metadata"
            aria-label="Sample flower video"
          />
        </div>
      </ShowcaseCard>

      <ShowcaseCard
        title="Light appearance"
        description="A floating pill control bar over the stage."
        span="full"
        align="start"
      >
        <div className="studio-video-shell">
          <Video
            appearance="light"
            src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
            preload="metadata"
            aria-label="Sample flower video in light appearance"
          />
        </div>
      </ShowcaseCard>
    </PageShell>
  );
}

export {
  AvatarPage,
  BadgePage,
  DrawerPage,
  ModalPage,
  PopoverPage,
  TablePage,
  TagPage,
  TooltipPage,
  VideoPage,
};