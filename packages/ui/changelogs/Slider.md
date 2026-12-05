# Slider

## [Unreleased]

### Changed

- 拇指阴影升级为三层：`--slider-size-thumb-shadow-1-*` / `--slider-color-thumb-shadow-1`、新增 `--slider-size-thumb-shadow-near-*` / `--slider-color-thumb-shadow-near` 近距层与 `--slider-size-thumb-shadow-2-*` / `--slider-color-thumb-shadow-2` 描边层；显式 `--slider-thumb-shadow` 覆盖仍优先。

## 3.1.0

### Fixed
- 禁用 Slider 的隐藏输入不再参与原生表单提交，单值与范围滑块均生效。

### Changed
- 进度条端点圆角接入组件 Token，大尺寸区分起点与滑块端，并适配范围、纵向、RTL 和 inverted。
- 普通/禁用轨道、进度、滑块和标记颜色，以及标记独立宽高、圆角和两层阴影参数接入组件 Token。
- 两档轨道厚度、滑块独立宽高及轨道/滑块圆角接入组件 Token，覆盖横纵方向并保留显式旧尺寸覆盖。

## 2.9.0

### Fixed
- 滑块两层阴影通过组件 Token 引用效果变量，关闭效果时透明。
- 挂载 / 重载 / 切换场景下，拇指与进度条不再从起点动画到当前值；位移过渡仍保留给点击轨道与键盘跳变

## 2.8.0

### Added
- `orientation`：`horizontal`（默认）/ `vertical`，竖向轨道用于 Video 音量弹出层等场景

## 2.6.1

### Changed
- 进度条端点圆角接入组件 Token，大尺寸区分起点与滑块端，并适配范围、纵向、RTL 和 inverted。
- 普通/禁用轨道、进度、滑块和标记颜色，以及标记独立宽高、圆角和两层阴影参数接入组件 Token。
- 拇指阴影统一为 `BasicShadow-Level4WithLine`

## 2.5.0

### Added
- `showValueTooltip`：悬停拇指、拖动或按住轨道调整时，在对应拇指上方显示数值提示
- `formatValueTooltip`：自定义数值提示文案，签名 `(value, index) => ReactNode`

### Changed
- 进度条端点圆角接入组件 Token，大尺寸区分起点与滑块端，并适配范围、纵向、RTL 和 inverted。
- 普通/禁用轨道、进度、滑块和标记颜色，以及标记独立宽高、圆角和两层阴影参数接入组件 Token。
- 视觉重绘：默认宽度 70→96；轨道更粗且取消描边（Default / Big 共用填充色，仅高度与拇指尺寸不同）；拇指改为白底 + 主色实心芯 + 阴影（不再用描边环）
- 禁用态：拇指芯改用次要色，与轨道 OFF 填充对齐
- 拇指悬停略放大、按下略缩小（只作用于视觉层，不带动数值提示）
- 拇指光标由 `grab` 改为 `pointer`
- 点击轨道 / 键盘跳变时，拇指位移与进度条带过渡；拖动时关闭位移过渡以跟手
- 尊重 `prefers-reduced-motion`：关闭拇指缩放、跳变与数值提示过渡

### Fixed
- `type` 在 `default` ↔ `range` 间切换时重新挂载，避免第二拇指不显示

