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
import { ModelManagementModalDemo } from "../../ModelManagementModalDemo";
import { VariantMatrix } from "../VariantMatrix";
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
  "light",
] as const;

const TOOLTIP_SIDES = ["top", "right", "bottom", "left"] as const;
const DRAWER_SIDES = ["left", "right", "top", "bottom"] as const;

type TableContent =
  | "text"
  | "icon+text"
  | "icon-place+text"
  | "people"
  | "badge"
  | "switch"
  | "action"
  | "checkbox";

const TABLE_CONTENTS: TableContent[] = [
  "text",
  "icon+text",
  "icon-place+text",
  "people",
  "badge",
  "switch",
  "action",
  "checkbox",
];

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

function TableContentCell({ content }: { content: TableContent }) {
  switch (content) {
    case "icon+text":
      return (
        <TableCell
          content="icon+text"
          icon={<GeneralSetting aria-hidden />}
          text="Auto save"
          caption="Every 30 seconds"
        />
      );
    case "icon-place+text":
      return (
        <TableCell
          content="icon-place+text"
          icon={<SymbolInformationCircle aria-hidden />}
          text="Placeholder icon"
          caption="Muted leading glyph"
        />
      );
    case "people":
      return (
        <TableCell
          content="people"
          text="Alex Chen"
          caption="Design lead"
          people={<Avatar level="text" content="icon" icon={<UsersUser />} />}
        />
      );
    case "badge":
      return (
        <TableCell
          content="badge"
          badge={
            <Badge style="success" level="caption">
              Active
            </Badge>
          }
        />
      );
    case "switch":
      return (
        <TableCell
          content="switch"
          switchProps={{ defaultChecked: true, "aria-label": "Enabled" }}
        />
      );
    case "action":
      return (
        <TableCell
          content="action"
          actions={
            <Button
              mode="noBackground"
              size="small"
              iconOnly
              aria-label="Open row"
              leftIcon={<DirectionArrowRight aria-hidden />}
            />
          }
        />
      );
    case "checkbox":
      return (
        <TableCell
          content="checkbox"
          checkboxProps={{ "aria-label": "Select row" }}
        />
      );
    case "text":
    default:
      return <TableCell content="text" text="Text value" />;
  }
}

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
        title="Levels × content"
        description="Six type-aware sizes across text, icon and picture content."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Avatar — level against content type."
          columns={["text", "icon", "picture"]}
          minWidth={480}
          rows={AVATAR_LEVELS.map((level) => ({
            label: level,
            cells: [
              <Avatar key="text" level={level}>
                SP
              </Avatar>,
              <Avatar
                key="icon"
                level={level}
                content="icon"
                icon={<UsersUser aria-hidden />}
              />,
              <Avatar
                key="picture"
                level={level}
                content="picture"
                src={AVATAR_URL}
                alt="Portrait of Alex Chen"
              />,
            ],
          }))}
        />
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
      description="Compact status chips in seven semantic styles, two sizes and filled or light surfaces."
      uiSdk
    >
      <ShowcaseCard
        title="Styles × surface"
        description="Theme, info, fail, warning, success, normal and light on secondary and primary fills."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Badge — semantic style against primary surface."
          columns={["secondary", "primary"]}
          minWidth={420}
          rows={BADGE_STYLES.map((style) => ({
            label: style,
            hint: style === "light" ? "secondary surface only" : undefined,
            cells: [
              <Badge key="secondary" style={style}>
                {style}
              </Badge>,
              <Badge key="primary" style={style} primary>
                {style}
              </Badge>,
            ],
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Levels & content"
        description="Caption and text sizes with icons and numeric content."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Badge — level against content slot."
          columns={["caption", "text"]}
          minWidth={420}
          rows={[
            {
              label: "default",
              cells: [
                <Badge key="caption" level="caption">
                  Caption
                </Badge>,
                <Badge key="text" level="text">
                  Text
                </Badge>,
              ],
            },
            {
              label: "left icon",
              cells: [
                <Badge
                  key="caption"
                  level="caption"
                  style="success"
                  leftIcon={<SymbolInformationCircle aria-hidden />}
                >
                  Verified
                </Badge>,
                <Badge
                  key="text"
                  level="text"
                  style="success"
                  leftIcon={<SymbolInformationCircle aria-hidden />}
                >
                  Verified
                </Badge>,
              ],
            },
            {
              label: "right icon",
              cells: [
                <Badge
                  key="caption"
                  level="caption"
                  style="warning"
                  rightIcon={<DirectionArrowRight aria-hidden />}
                >
                  Pending
                </Badge>,
                <Badge
                  key="text"
                  level="text"
                  style="warning"
                  rightIcon={<DirectionArrowRight aria-hidden />}
                >
                  Pending
                </Badge>,
              ],
            },
            {
              label: "numeric count",
              cells: [
                <Badge key="caption" level="caption">
                  12
                </Badge>,
                <Badge key="text" level="text">
                  1,284
                </Badge>,
              ],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Sizes"
        description="Default and large padding at the caption and text levels."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Badge — size against level."
          columns={["default", "large"]}
          minWidth={420}
          rows={(["caption", "text"] as const).map((level) => ({
            label: level,
            cells: [
              <Badge key="default" level={level} style="theme">
                Badge
              </Badge>,
              <Badge key="large" level={level} size="large" style="theme">
                Badge
              </Badge>,
            ],
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Line height fix"
        description="Align the chip to the text or subtitle line, or turn the fix off."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Badge — lineHeightFix against level."
          columns={["text", "subtitle", "off"]}
          minWidth={480}
          rows={(["caption", "text"] as const).map((level) => ({
            label: level,
            cells: (["text", "subtitle", "off"] as const).map((fix) => (
              <Badge key={fix} level={level} style="info" lineHeightFix={fix}>
                {fix}
              </Badge>
            )),
          }))}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Icon color"
        description="Left and right icons inherit the text color of each semantic style."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Badge — icon slot against semantic style."
          columns={[...BADGE_STYLES]}
          minWidth={820}
          rows={[
            {
              label: "left icon",
              cells: BADGE_STYLES.map((style) => (
                <Badge
                  key={style}
                  style={style}
                  leftIcon={<SymbolInformationCircle aria-hidden />}
                >
                  {style}
                </Badge>
              )),
            },
            {
              label: "right icon",
              cells: BADGE_STYLES.map((style) => (
                <Badge
                  key={style}
                  style={style}
                  rightIcon={<DirectionArrowRight aria-hidden />}
                >
                  {style}
                </Badge>
              )),
            },
          ]}
        />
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
        title="Sizes"
        description="Default and large dialog surfaces with composed slots."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Modal — content size."
          columns={["default", "large"]}
          minWidth={420}
          rows={[
            {
              label: "composed dialog",
              cells: (["default", "large"] as const).map((size) => (
                <Modal key={size}>
                  <ModalTrigger asChild>
                    <Button mode="default" className="studio-capitalize">
                      {size} modal
                    </Button>
                  </ModalTrigger>
                  <ModalContent size={size}>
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
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Product-scale shell"
        description="Navigation, cards and cascaders composed inside a large modal."
        span="full"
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
        description="All four edges: left, right, top and bottom."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Drawer — edge placement."
          columns={DRAWER_SIDES}
          minWidth={520}
          rows={[
            {
              label: "position",
              cells: DRAWER_SIDES.map((position) => (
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
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Composed sheet"
        description="Header, body and footer keep their rhythm on narrow surfaces."
        span="full"
        align="start"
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
        title="Appearances × arrow"
        description="Neutral, primary and tooltip skins with the caret on and off."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Popover — appearance against arrow visibility."
          columns={["default", "tooltip", "primary"]}
          minWidth={560}
          rows={[
            {
              label: "showArrow",
              cells: (
                [
                  ["default", "Neutral"],
                  ["tooltip", "Tooltip"],
                  ["primary", "Primary"],
                ] as const
              ).map(([appearance, label]) => (
                <Popover key={appearance}>
                  <PopoverTrigger asChild>
                    <Button mode="default">{label}</Button>
                  </PopoverTrigger>
                  <PopoverContent appearance={appearance} showArrow>
                    {label} surface with the caret pointing at the trigger.
                  </PopoverContent>
                </Popover>
              )),
            },
            {
              label: "no arrow",
              cells: (
                [
                  ["default", "Neutral"],
                  ["tooltip", "Tooltip"],
                  ["primary", "Primary"],
                ] as const
              ).map(([appearance, label]) => (
                <Popover key={appearance}>
                  <PopoverTrigger asChild>
                    <Button mode="second">{label}</Button>
                  </PopoverTrigger>
                  <PopoverContent appearance={appearance} showArrow={false}>
                    {label} surface without the caret.
                  </PopoverContent>
                </Popover>
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="HoverPopover"
        description="Hover intent on desktop, tap on touch, with interactive content."
        span="full"
        align="start"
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
        title="Cell content types"
        description="Every cell renderer, one per column."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Table — cell content renderers."
          columns={TABLE_CONTENTS}
          minWidth={880}
          rows={[
            {
              label: "content",
              cells: TABLE_CONTENTS.map((content) => (
                <Table key={content} className="studio-matrix__full">
                  <TableRow>
                    <TableContentCell content={content} />
                  </TableRow>
                </Table>
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Selection & empty"
        description="A selectable table and an empty body state."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Table — selection and empty states."
          columns={["selection", "empty"]}
          minWidth={720}
          rows={[
            {
              label: "body",
              cells: [
                <div key="selection" className="studio-table-demo">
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
                            <Avatar
                              level="text"
                              content="icon"
                              icon={<UsersUser />}
                            />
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
                </div>,
                <div key="empty" className="studio-table-demo">
                  <Table>
                    <TableRow header>
                      <TableHead>Member</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                    <TableRow>
                      <TableCell content="text" text="No members yet" />
                      <TableCell content="text" text="—" />
                      <TableCell content="text" text="—" />
                    </TableRow>
                  </Table>
                </div>,
              ],
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="Rich cells"
        description="Icon, switch and trailing action cells in a settings table."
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
  return (
    <PageShell
      kicker={KICKER}
      name="Tag"
      zh="标签"
      description="Warm, dismissible labels — including people tags with an avatar prefix."
      uiSdk
    >
      <ShowcaseCard
        title="Levels × content"
        description="Caption and text tags across icons, closable, disabled and people prefixes."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Tag — level against content composition."
          columns={["caption", "text"]}
          minWidth={520}
          rows={[
            {
              label: "default text",
              cells: [
                <Tag key="caption" level="caption">
                  Design
                </Tag>,
                <Tag key="text" level="text">
                  Design
                </Tag>,
              ],
            },
            {
              label: "closable",
              cells: [
                <Tag
                  key="caption"
                  level="caption"
                  closable
                  onClose={() => undefined}
                >
                  Dismissible
                </Tag>,
                <Tag
                  key="text"
                  level="text"
                  closable
                  onClose={() => undefined}
                >
                  Dismissible
                </Tag>,
              ],
            },
            {
              label: "left icon",
              cells: [
                <Tag
                  key="caption"
                  level="caption"
                  leftIcon={<GeneralSetting aria-hidden />}
                >
                  Settings
                </Tag>,
                <Tag
                  key="text"
                  level="text"
                  leftIcon={<GeneralSetting aria-hidden />}
                >
                  Settings
                </Tag>,
              ],
            },
            {
              label: "right icon",
              cells: [
                <Tag
                  key="caption"
                  level="caption"
                  rightIcon={<DirectionArrowRight aria-hidden />}
                >
                  Pending
                </Tag>,
                <Tag
                  key="text"
                  level="text"
                  rightIcon={<DirectionArrowRight aria-hidden />}
                >
                  Pending
                </Tag>,
              ],
            },
            {
              label: "disabled",
              cells: [
                <Tag key="caption" level="caption" disabled>
                  Disabled
                </Tag>,
                <Tag key="text" level="text" disabled>
                  Disabled
                </Tag>,
              ],
            },
            {
              label: "people · text avatar",
              cells: [
                <Tag
                  key="caption"
                  level="caption"
                  content="people"
                  avatarText="AC"
                >
                  Alex Chen
                </Tag>,
                <Tag
                  key="text"
                  level="text"
                  content="people"
                  avatarText="AC"
                >
                  Alex Chen
                </Tag>,
              ],
            },
            {
              label: "people · picture avatar",
              cells: [
                <Tag
                  key="caption"
                  level="caption"
                  content="people"
                  avatarSrc={AVATAR_URL}
                >
                  Sam Rivera
                </Tag>,
                <Tag
                  key="text"
                  level="text"
                  content="people"
                  avatarSrc={AVATAR_URL}
                >
                  Sam Rivera
                </Tag>,
              ],
            },
          ]}
        />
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
        title="Sides × levels"
        description="Four placements on the caption and text surfaces, with icon slots."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Tooltip — placement against content level."
          columns={TOOLTIP_SIDES}
          minWidth={600}
          rows={[
            {
              label: "caption",
              cells: TOOLTIP_SIDES.map((side) => (
                <Tooltip key={side}>
                  <TooltipTrigger asChild>
                    <Button mode="second" size="small">
                      {side}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side={side}>Tooltip on {side}</TooltipContent>
                </Tooltip>
              )),
            },
            {
              label: "text level",
              cells: TOOLTIP_SIDES.map((side) => (
                <Tooltip key={side}>
                  <TooltipTrigger asChild>
                    <Button mode="default" size="small">
                      {side}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side={side} level="text">
                    Larger tooltip on {side}
                  </TooltipContent>
                </Tooltip>
              )),
            },
            {
              label: "leading icon",
              cells: TOOLTIP_SIDES.map((side) => (
                <Tooltip key={side}>
                  <TooltipTrigger asChild>
                    <Button mode="second" size="small">
                      {side}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent
                    side={side}
                    leadingIcon={<GeneralSetting width={14} height={14} aria-hidden />}
                  >
                    Settings on {side}
                  </TooltipContent>
                </Tooltip>
              )),
            },
            {
              label: "trailing icon",
              cells: TOOLTIP_SIDES.map((side) => (
                <Tooltip key={side}>
                  <TooltipTrigger asChild>
                    <Button mode="second" size="small">
                      {side}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent
                    side={side}
                    trailingIcon={
                      <DirectionArrowRight width={14} height={14} aria-hidden />
                    }
                  >
                    Continue on {side}
                  </TooltipContent>
                </Tooltip>
              )),
            },
          ]}
        />
      </ShowcaseCard>

      <ShowcaseCard
        title="ResponsiveTooltip"
        description="Hover on desktop, long-press on touch — same skin on both."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="ResponsiveTooltip — alignment variants."
          columns={["center", "align start"]}
          rows={[
            {
              label: "trigger",
              cells: [
                <ResponsiveTooltip
                  key="center"
                  content="Long-press me on a phone"
                >
                  <Button mode="default">Responsive</Button>
                </ResponsiveTooltip>,
                <ResponsiveTooltip
                  key="start"
                  content="Aligned to the start"
                  align="start"
                >
                  <Button mode="default">Align start</Button>
                </ResponsiveTooltip>,
              ],
            },
          ]}
        />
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
        title="Appearances"
        description="Default stacked controls and the floating light pill bar."
        span="full"
        align="start"
      >
        <VariantMatrix
          caption="Video — control bar appearance."
          columns={["default", "light"]}
          minWidth={640}
          rows={[
            {
              label: "player",
              cells: (["default", "light"] as const).map((appearance) => (
                <div key={appearance} className="studio-video-shell">
                  <Video
                    appearance={appearance}
                    src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
                    preload="metadata"
                    aria-label={`Sample flower video in ${appearance} appearance`}
                  />
                </div>
              )),
            },
          ]}
        />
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