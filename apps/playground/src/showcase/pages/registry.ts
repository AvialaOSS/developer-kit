import {
  GeneralCard,
  GeneralNotification,
  GeneralSetting,
  GeneralTodoList,
  SymbolAdd,
  SymbolApps,
  SymbolInfinite,
} from "@aviala-design/icons";
import { createElement, type ReactNode } from "react";
import { OverviewSection } from "../sections/OverviewSection";
import {
  ButtonGroupPage,
  ButtonPage,
  LinkPage,
  SegmentatorPage,
  SwitchPage,
} from "./basic-input";
import { AlertPage, FeedbackPage, LoadingPage, ProgressPage } from "./feedback";
import {
  AvatarPage,
  BadgePage,
  DrawerPage,
  ModalPage,
  PopoverPage,
  TablePage,
  TagPage,
  TooltipPage,
  VideoPage,
} from "./information-display";
import {
  CascaderPage,
  CheckboxPage,
  ColorPickerPage,
  DatePickerPage,
  FormFieldPage,
  InputGroupPage,
  InputPage,
  MultiSelectPage,
  NumberInputPage,
  RadioGroupPage,
  RatePage,
  ScrollPickerPage,
  SelectPage,
  SliderPage,
  TextareaPage,
  TimePickerPage,
  UploadPage,
} from "./information-collect";
import {
  IconsPage,
  ScrollPage,
  TypefacePage,
  TypographyPage,
} from "./system-composition";
import {
  AnchorPage,
  BreadcrumbPage,
  CardPage,
  ListPage,
  NavigationPage,
  PageheadPage,
  PaginationPage,
  StepsPage,
  TabPage,
} from "./structure-navigation";

/** The six sidebar groups, in the same order as the Spiral IA. */
export type StudioSectionId =
  | "information-display"
  | "information-collect"
  | "basic-input"
  | "feedback"
  | "system-composition"
  | "structure-navigation";

export type StudioCategoryId = "overview" | StudioSectionId;

export type StudioComponentPage = {
  /** URL key — `?c=<slug>`. */
  slug: string;
  /** English component name. */
  name: string;
  /** Chinese sidebar label. */
  zh: string;
  category: StudioCategoryId;
  /** One-line page description. */
  description: string;
  /** Marked for components running on the UI SDK core. */
  uiSdk?: true;
  render: () => ReactNode;
};

export type StudioSection = {
  id: StudioSectionId;
  /** Chinese group label. */
  label: string;
  /** English group label, used as the page kicker. */
  english: string;
  description: string;
  icon: ReactNode;
  components: StudioComponentPage[];
};

function page(
  slug: string,
  name: string,
  zh: string,
  category: StudioSectionId,
  description: string,
  render: () => ReactNode,
  uiSdk = false
): StudioComponentPage {
  return {
    slug,
    name,
    zh,
    category,
    description,
    render,
    ...(uiSdk ? { uiSdk: true as const } : {}),
  };
}

export const OVERVIEW_PAGE: StudioComponentPage = {
  slug: "overview",
  name: "Overview",
  zh: "总览",
  category: "overview",
  description:
    "A curated first look at the Spiral v4 component language and the live token system.",
  render: () => createElement(OverviewSection),
};

const DISPLAY = "information-display";
const COLLECT = "information-collect";
const INPUT = "basic-input";
const FEEDBACK = "feedback";
const SYSTEM = "system-composition";
const STRUCTURE = "structure-navigation";

export const STUDIO_SECTIONS: StudioSection[] = [
  {
    id: DISPLAY,
    label: "信息展示",
    english: "Information display",
    description: "Identity, status and content surfaces.",
    icon: createElement(GeneralCard, {
      width: 15,
      height: 15,
      "aria-hidden": true,
    }),
    components: [
      page(
        "avatar",
        "Avatar",
        "头像",
        DISPLAY,
        "Identity at a glance — initials, icons and photos on the same type-aware scale.",
        () => createElement(AvatarPage),
        true
      ),
      page(
        "badge",
        "Badge",
        "徽章",
        DISPLAY,
        "Compact status chips in seven semantic styles, two sizes and filled or light surfaces.",
        () => createElement(BadgePage)
      ),
      page(
        "modal",
        "Modal",
        "模态框",
        DISPLAY,
        "A focused dialog surface with composed header, body and footer slots.",
        () => createElement(ModalPage),
        true
      ),
      page(
        "drawer",
        "Drawer",
        "抽屉",
        DISPLAY,
        "Edge-anchored sheets for supporting flows, with the same composed slots as Modal.",
        () => createElement(DrawerPage),
        true
      ),
      page(
        "popover",
        "Popover",
        "弹出层",
        DISPLAY,
        "Rich content on a floating surface, plus the hover-intent variant for previews.",
        () => createElement(PopoverPage),
        true
      ),
      page(
        "table",
        "Table",
        "表格",
        DISPLAY,
        "Dense rows composed from table cells — text, people, badges, switches and actions.",
        () => createElement(TablePage)
      ),
      page(
        "tag",
        "Tag",
        "标签",
        DISPLAY,
        "Warm, dismissible labels — including people tags with an avatar prefix.",
        () => createElement(TagPage)
      ),
      page(
        "tooltip",
        "Tooltip",
        "工具提示",
        DISPLAY,
        "Short, inverted hints with placement control, plus the touch-friendly ResponsiveTooltip.",
        () => createElement(TooltipPage),
        true
      ),
      page(
        "video",
        "Video",
        "视频",
        DISPLAY,
        "A themed media stage with its own control bar, playback rate and fit controls.",
        () => createElement(VideoPage)
      ),
    ],
  },
  {
    id: COLLECT,
    label: "信息采集",
    english: "Information collect",
    description: "Inputs, pickers and validation.",
    icon: createElement(GeneralSetting, {
      width: 15,
      height: 15,
      "aria-hidden": true,
    }),
    components: [
      page(
        "cascader",
        "Cascader",
        "级联选择",
        COLLECT,
        "Path-aware columns for deep option trees, with search and field triggers.",
        () => createElement(CascaderPage),
        true
      ),
      page(
        "checkbox",
        "Checkbox",
        "复选框",
        COLLECT,
        "Binary and mixed states, round and huge variants, and full checkbox rows.",
        () => createElement(CheckboxPage),
        true
      ),
      page(
        "color-picker",
        "ColorPicker",
        "颜色选择",
        COLLECT,
        "Area, sliders and inputs on a themed panel that stays in sync with the palette.",
        () => createElement(ColorPickerPage),
        true
      ),
      page(
        "date-picker",
        "DatePicker",
        "日期选择",
        COLLECT,
        "Single dates, ranges and date-time values with a typed field.",
        () => createElement(DatePickerPage),
        true
      ),
      page(
        "form-field",
        "FormField",
        "表单字段",
        COLLECT,
        "Label, description and error plumbing shared by every Spiral control — here with react-hook-form + zod.",
        () => createElement(FormFieldPage),
        true
      ),
      page(
        "input",
        "Input",
        "输入框",
        COLLECT,
        "Text entry with slots, badges, three appearances and the shared focus ring.",
        () => createElement(InputPage),
        true
      ),
      page(
        "number-input",
        "NumberInput",
        "数字输入",
        COLLECT,
        "Stepped numeric entry with three appearances, min/max clamping, badges and a monospaced style.",
        () => createElement(NumberInputPage),
        true
      ),
      page(
        "radio-group",
        "RadioGroup",
        "单选组",
        COLLECT,
        "One choice from a set, as standard rows or selectable cards.",
        () => createElement(RadioGroupPage),
        true
      ),
      page(
        "scroll-picker",
        "ScrollPicker",
        "滚轮选择",
        COLLECT,
        "Looping wheel columns with sticky snapping and keyboard support.",
        () => createElement(ScrollPickerPage)
      ),
      page(
        "select",
        "Select",
        "选择器",
        COLLECT,
        "Grouped options, nested submenus and people rows in one focused panel.",
        () => createElement(SelectPage),
        true
      ),
      page(
        "multi-select",
        "MultiSelect",
        "多选",
        COLLECT,
        "Stacked tags with keyboard removal and a popover that stays open.",
        () => createElement(MultiSelectPage),
        true
      ),
      page(
        "rate",
        "Rate",
        "评分",
        COLLECT,
        "Star and like ratings with hover previews, half steps and keyboard control.",
        () => createElement(RatePage),
        true
      ),
      page(
        "input-group",
        "InputGroup",
        "输入组",
        COLLECT,
        "Prefix and suffix addons that keep the input shell intact.",
        () => createElement(InputGroupPage)
      ),
      page(
        "slider",
        "Slider",
        "滑块",
        COLLECT,
        "Single, range, large and vertical tracks with value tooltips.",
        () => createElement(SliderPage),
        true
      ),
      page(
        "textarea",
        "Textarea",
        "多行输入",
        COLLECT,
        "Multi-line text with an optional character controller and resize handle.",
        () => createElement(TextareaPage),
        true
      ),
      page(
        "time-picker",
        "TimePicker",
        "时间选择",
        COLLECT,
        "Wheel selection with optional seconds and a typed field.",
        () => createElement(TimePickerPage),
        true
      ),
      page(
        "upload",
        "Upload",
        "上传",
        COLLECT,
        "Button-style and drop-zone uploads plus default and grouped file lists with live status.",
        () => createElement(UploadPage),
        true
      ),
    ],
  },
  {
    id: INPUT,
    label: "基础输入",
    english: "Basic input",
    description: "The action and toggle vocabulary.",
    icon: createElement(SymbolAdd, {
      width: 15,
      height: 15,
      "aria-hidden": true,
    }),
    components: [
      page(
        "button",
        "Button",
        "按钮",
        INPUT,
        "One action vocabulary across the system — choose weight, never re-style.",
        () => createElement(ButtonPage),
        true
      ),
      page(
        "button-group",
        "ButtonGroup",
        "按钮组",
        INPUT,
        "Paired actions with an optional caption, kept on one baseline.",
        () => createElement(ButtonGroupPage)
      ),
      page(
        "link",
        "Link",
        "链接",
        INPUT,
        "Inline navigation that inherits the type scale and focus ring.",
        () => createElement(LinkPage),
        true
      ),
      page(
        "segmentator",
        "Segmentator",
        "分段器",
        INPUT,
        "A tactile segmented control with drag support and two visual modes.",
        () => createElement(SegmentatorPage),
        true
      ),
      page(
        "switch",
        "Switch",
        "开关",
        INPUT,
        "A single on/off decision at two sizes, with the same focus language as inputs.",
        () => createElement(SwitchPage),
        true
      ),
    ],
  },
  {
    id: FEEDBACK,
    label: "响应与反馈",
    english: "Response & feedback",
    description: "Status, guidance and progress.",
    icon: createElement(GeneralNotification, {
      width: 15,
      height: 15,
      "aria-hidden": true,
    }),
    components: [
      page(
        "alert",
        "Alert",
        "提示",
        FEEDBACK,
        "Inline status messaging in five semantic types, with light, small and action variants.",
        () => createElement(AlertPage)
      ),
      page(
        "feedback",
        "Feedback",
        "反馈",
        FEEDBACK,
        "Page-level feedback with a larger status glyph, inline action and optional primary surface.",
        () => createElement(FeedbackPage)
      ),
      page(
        "loading",
        "Loading",
        "加载",
        FEEDBACK,
        "Theme-aware progress that follows the typography scale and button sizes.",
        () => createElement(LoadingPage)
      ),
      page(
        "progress",
        "Progress",
        "进度",
        FEEDBACK,
        "Bar and ring indicators with success/fail tones and an optional numeric label.",
        () => createElement(ProgressPage),
        true
      ),
    ],
  },
  {
    id: SYSTEM,
    label: "系统组合",
    english: "System composition",
    description: "Typography, icons and scroll chrome.",
    icon: createElement(SymbolApps, {
      width: 15,
      height: 15,
      "aria-hidden": true,
    }),
    components: [
      page(
        "icons",
        "Icons",
        "图标",
        SYSTEM,
        "The generated Aviala icon set — thickness, mode and size stay consistent across the system.",
        () => createElement(IconsPage)
      ),
      page(
        "typeface",
        "Typeface",
        "字体组合",
        SYSTEM,
        "Preset line combinations that keep primary and secondary copy on the same scale.",
        () => createElement(TypefacePage)
      ),
      page(
        "scroll",
        "Scroll",
        "滚动条",
        SYSTEM,
        "Scrollable regions with the Aviala thumb and track chrome, in both orientations.",
        () => createElement(ScrollPage),
        true
      ),
      page(
        "typography",
        "Typography",
        "排版",
        SYSTEM,
        "The eight-level type scale shared by every Spiral component.",
        () => createElement(TypographyPage)
      ),
    ],
  },
  {
    id: STRUCTURE,
    label: "结构导航",
    english: "Structure navigation",
    description: "Page-level structure and wayfinding.",
    icon: createElement(GeneralTodoList, {
      width: 15,
      height: 15,
      "aria-hidden": true,
    }),
    components: [
      page(
        "anchor",
        "Anchor",
        "锚点",
        STRUCTURE,
        "A rail-led table of contents with indent levels and an activated state.",
        () => createElement(AnchorPage)
      ),
      page(
        "breadcrumb",
        "Breadcrumb",
        "面包屑",
        STRUCTURE,
        "Hierarchy at a glance, with a collapsed middle path that opens into a menu.",
        () => createElement(BreadcrumbPage)
      ),
      page(
        "card",
        "Card",
        "卡片",
        STRUCTURE,
        "A composed surface with head, body and bottom slots for settings and summaries.",
        () => createElement(CardPage)
      ),
      page(
        "list",
        "List",
        "列表",
        STRUCTURE,
        "Select, action and switch rows with shaped leading icons.",
        () => createElement(ListPage)
      ),
      page(
        "navigation",
        "Navigation",
        "导航",
        STRUCTURE,
        "Vertical and horizontal navigation groups with an animated active rail and flyout menus.",
        () => createElement(NavigationPage),
        true
      ),
      page(
        "pagehead",
        "Pagehead",
        "页头",
        STRUCTURE,
        "A page-level heading block with breadcrumb, back control, description and actions.",
        () => createElement(PageheadPage)
      ),
      page(
        "pagination",
        "Pagination",
        "分页",
        STRUCTURE,
        "Page controls with a jump field, page-size changer and a collapsed ellipsis menu.",
        () => createElement(PaginationPage),
        true
      ),
      page(
        "steps",
        "Steps",
        "步骤条",
        STRUCTURE,
        "Progress through a sequence with done, current, waiting, warning and fail states.",
        () => createElement(StepsPage)
      ),
      page(
        "tab",
        "Tab",
        "标签页",
        STRUCTURE,
        "Section switching with an animated default indicator, card ears and a tiled mode.",
        () => createElement(TabPage),
        true
      ),
    ],
  },
];

export const OVERVIEW_ICON = createElement(SymbolInfinite, {
  width: 15,
  height: 15,
  "aria-hidden": true,
});

/** Every page, including Overview, in sidebar order. */
export const STUDIO_PAGES: StudioComponentPage[] = [
  OVERVIEW_PAGE,
  ...STUDIO_SECTIONS.flatMap((section) => section.components),
];

export function findStudioPage(slug: string | null | undefined) {
  return STUDIO_PAGES.find((item) => item.slug === slug) ?? OVERVIEW_PAGE;
}

export function findStudioSection(id: StudioCategoryId) {
  return STUDIO_SECTIONS.find((section) => section.id === id);
}
