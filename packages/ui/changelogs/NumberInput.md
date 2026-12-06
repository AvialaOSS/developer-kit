# NumberInput

## [Unreleased]

### Added

- 新增 `appearance` 属性（`InputAppearance`：`default` | `outline` | `no-background`），`outline` 背景默认/禁用对齐透明体系（`quaternary-background-default`），并通过 `::before` 镂空遮罩与 `@property` 渐变插值实现 `250ms ease` 平滑过渡（同步补齐默认悬浮规则与步进按钮过渡）。
- 新增 `numberStyle` 作为 `inputStyle` 的别名（`numberStyle ?? inputStyle`），两者同时传入时 `numberStyle` 优先；`inputStyle` 行为保持不变。
- `leftBadge` / `rightBadge` 同步接入新版 `badge area` 规范（`text` + `large` + `lineHeightFix="off"`，`default` 失焦 `light`/聚焦 `normal`，`outline`/`no-background` 始终 `normal`）。

## 3.1.0

### Fixed

- 禁用输入保持表面不透明，内容与文字按 Figma 图层分别消费组件透明度 Token，占位符不重复淡化。

### Fixed
- 共享输入框悬浮背景在局部主题中重新解析，保留显式 input-bg-hover 覆盖。

### Changed
- 步进按钮的横向 padding、半圆角及交互背景消费对应 Button Token；箭头按设计使用共享基础尺寸，移除人为偏移。
- 尺寸、图标、背景、文字、焦点描边及阴影消费 NumberInput 组件 Token，保留显式旧变量覆盖。
- 步进区域消费独立 gap 和纵向 padding，两个按钮均分剩余高度；大号内容纵向 padding 对齐设计。
