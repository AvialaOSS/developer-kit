# Badge

## [Unreleased]

### Added

- 新增 `style="light"` 浅色样式，消费 `--badge-color-light-secondary-*` 背景、文字与图标 Token；light 仅有 secondary 表面，传入 `primary` 时文字保持深色。
- 新增 `size` 属性（导出 `BadgeSize`：`default` | `large`），large 按字级消费 `--badge-size-{caption|text}-large-padding-x/y`；默认尺寸不输出额外类名。

### Changed

- LineHeightFix 外层最小高度改用 `--badge-size-caption-align-to-text-level-height` / `--badge-size-text-align-to-subtitle-level-height` Fix 高度 Token。
- secondary 图标颜色按样式消费 `--badge-color-{level}-{style}-secondary-icon-default`，与文字配色一致；primary 图标沿用 `--badge-color-{level}-primary-icon-default`。

## 3.1.0

### Changed
- 分离外层行高留白与内层彩色表面，接入背景、内外层 x/y 内边距、圆角、间距及图标尺寸 Token；保留 caption OFF/normal 圆角与 text warning 间距差异。
- 六种配色的 primary/secondary 文字按 caption/text 独立消费组件 Token。
- 图标消费独立组件颜色，不再默认继承文字配色；支持 badge-icon-fg 覆盖，显式 badge-fg 仍可统一覆盖文字与图标。
