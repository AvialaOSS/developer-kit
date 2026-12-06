# MultiSelect

## [Unreleased]

### Fixed

- 点击浮层外部时焦点留在用户点击的位置，不再被拉回触发器。
- 打开面板时不再给默认聚焦的已选中项套用悬浮灰底（仅键盘导航 `html[data-aviala-kbd]` 或真实 hover 高亮），选中对勾改为 `SymbolRightCircle` Medium。

## 3.1.0

### Added

- 新增 Select Tag 多选入口，支持受控/非受控数组值、标签移除、禁用选项、重复 name 表单值、方向键与 Home/End 导航。
- 复用 Select 输入及菜单 Token、Tag Text/OFF 变体和局部主题 Portal；选择后保持菜单打开，选中行仅增加主题色勾选图标。
- 非受控模式随表单重置恢复默认值；键盘导航复用共享边界处理，未选中时 ArrowUp 从末项打开。
