# Typography

## [Unreleased]

### Added

- 新增 `footnote` 字级（`TypographyLevel` 与 `typographyVariants`），消费 `--size-size-tiny` / `--line-height-line-height-tiny` / `--font-weight-regular`；白色 tone 复用 caption 白色前景 Token。

### Changed

- `title` 字级的文字与数字字重统一为 `var(--font-weight-medium, 500)`，不再使用 semibold/bold。