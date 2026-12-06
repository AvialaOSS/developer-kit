# Typography

## [Unreleased]

### Added

- 新增 `footnote` 字级（`TypographyLevel` 与 `typographyVariants`），消费 `--typography-footnote-size`（`--size-tiny`）/ `--typography-footnote-line-height`（`--line-height-tiny`）/ `--font-weight-regular`；白色 tone 复用 caption 白色前景 Token。

### Changed

- `title` 字级字号对齐 Figma `size-semilarge`（`--typography-title-size: var(--size-semilarge, 1.375rem)`，22px），文字与数字字重（`--typography-title-weight-text` / `--typography-title-weight-number`）统一为 `var(--font-weight-medium, 500)`，不再使用 semibold/bold。