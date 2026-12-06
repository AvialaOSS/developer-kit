# Breadcrumb

## [Unreleased]

### Changed

- `BreadcrumbItem` 可交互项背景接入新增的 `--breadcrumb-item-color-background-{default,hover,active}` Token（对齐 `Link` / `NoBackground Button` 透明体系），并为背景色与文字/图标透明度补充 `250ms ease` 过渡与 `prefers-reduced-motion` 降级。

## 3.1.0

### Added

- BreadcrumbItem 支持 description，在 Default 尺寸显示 caption 说明并消费独立颜色与文字间距 Token；Small 按设计保持单行。

### Changed

- 弹出菜单复用 Select Menu 的背景、边框、圆角、分组与菜单项布局和图标 Token，移除 Popover 内容层的重复内边距。
- 折叠按钮外层、留白层和内容层接入 Storage Token，内部复用 tiny/noBackgroundCustom Button；仅图标在收起时降低透明度，展开时恢复。
- 普通项与分隔符按 Figma 拆分外层、留白层和内容层，Default/Small 分别消费组件布局 Token。
- 文字、图标、分隔符颜色与透明度支持独立覆盖；图标容器高度独立于图标宽度，字体指标继续共用 Typography。
- 显式旧 Breadcrumb 布局覆盖仍保留；菜单 hover 背景与阴影策略仍使用现有兼容行为。
