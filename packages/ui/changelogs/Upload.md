# Upload

## [Unreleased]

### Added

- 新增 `UploadList`（`variant`：`default` | `grouped`）与 `UploadListItem`（`status`：`uploading` | `success` | `error`），并从主入口导出。
- `UploadListItem` 支持 `fileName`、`description`/`meta`、`progress`、`actions` 或 `onRetry`/`onRemove`/`onPreview`；文件图标来自 `@aviala-design/icons`，标题与说明使用 Typography，uploading 态渲染 Progress 进度条，回调动作渲染 Button 图标按钮组。
- 列表与列表项严格消费 `--upload-list-*` / `--upload-list-item-*` Token：grouped 卡片表面、分隔细线、内容留白与文字/图标配色；中英文 locale 新增 retry/remove/preview 标签。

### Changed

- `Upload` 交互态过渡动画（`250ms ease`）、`default` 样式的顶部高光渐变（`--button-color-primary-background-gradient-start/end`）以及 `large` 样式的 hover/active 填充色（`--button-color-tertiary-custom-background-hover/active`）均对齐 `Button`，并补充 `prefers-reduced-motion` 降级。

## 3.1.0

### Changed
- 按钮阴影完整消费对应 Button Token 并跟随效果开关；普通图标使用组件尺寸和默认透明度。
- 内部按钮尺寸、圆角与默认背景使用对应 Button Token；大尺寸主文案和说明文案分别消费 Upload 文字 Token。
- 对齐 Figma 的容器与按钮两层结构，Upload 的外层留白和间距可独立通过组件 Token 配置。
