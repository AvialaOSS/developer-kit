# ThemeProvider

## [Unreleased]

### Added

- ThemeCat 本地导出的 0.2.0 主题包已内置匹配的 Base 快照，可将默认导出直接传给 ThemeProvider 的 theme 属性。原始数据仍可通过 theme.json 和 base-release.json 读取。
- 新增 defineTheme 帮助函数，支持主题包对象或 JSON 字符串，以及直接导入的基础发布 JSON。同步校验主题包与基础发布（ProjectRelease）的 projectId、version 和 contentHash，返回冻结的 DefinedTheme 对象。
- ThemeProvider 支持 theme 单主题与 themes + defaultThemeId 多主题注册表两种接入方式，theme/themes 与 project 互斥，重复 id、缺失 defaultThemeId 等错误在渲染期抛出。
- useTheme 新增 themeId、themes 与 setTheme；setTheme 切换注册表主题，未知 id 抛错，相同 id 不触发重渲染，活跃主题 id 通过 localStorage（`${storageKey}:theme`）持久化。
- 主题模式下复用现有 project 管线：materializeTheme 物化后的项目走 applyProjectTheme、projectTarget 与弹层容器继承机制，亮暗、密度、效果切换行为与 project 模式一致。
- 切换主题或更新相同 id 的主题包时，保留上一主题的 CSS，物化完成后同步更新 CSS 和 data-theme。配合 projectTarget 可将主题 CSS 作用域限定在局部容器。

### Fixed

- 修复 Figma 插件等受限 iframe 中读取 localStorage 导致的白屏。存储不可用时使用默认主题，仍可在当前会话切换主题设置。

## 3.1.0

### Added

- 支持通过 project 接入标准 Token 项目，亮暗、密度和效果模式独立切换。
- 支持 projectTarget 局部主题容器与 projectCssOptions 输出配置；卸载后恢复容器原有属性。
- useTheme 提供 effects、setEffects 与 isProjectTheme；项目值由传入项目管理，旧调色控件不会重写项目 Token。
- 默认动态主题也通过标准项目生成组件 Token；密度和效果设置同步到默认静态及动态主题。

### Fixed

- 局部projectTarget为弹出层提供默认挂载位置，使菜单继承当前项目Token；全屏和显式弹层容器保持优先。

- 默认主题切换仅清理自身写入的变量，保留使用者自定义属性，并在清理时恢复原值。
- 共享 Typography 在局部主题容器重新解析，避免继承外层已解析字号而使密度切换失效。
