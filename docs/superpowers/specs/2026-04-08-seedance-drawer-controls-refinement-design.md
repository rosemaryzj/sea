# Seedance Drawer Controls Refinement Design

## Goal

把参数抽屉内容区里的开关和数量加减器继续收口成更接近官方的轻薄精致控件，降低默认组件库观感。

## Scope

- 只处理参数抽屉里的两类控件：
  - `toggle-pill`
  - `counter-control`
- 收敛尺寸、边界、阴影、hover 和图标线条粗细
- 不改 segmented buttons、不改输入框、不改文案结构

## Design

### 1. Toggle Pill

- 整体尺寸更小
- 轨道边界更淡，底色更轻
- 激活态不再有明显厚重色块，只保留克制的高亮
- 圆点更小，移动距离更精确
- hover 只做极弱提亮，不出现默认控件那种明显反馈

### 2. Counter Control

- 外层容器更轻、更薄，边界和阴影再弱一档
- `+ / -` 按钮缩小，图标更细，圆角更小
- 中间数字区域更精致，减少“按钮拼装感”
- hover 只做轻微底色浮动，不做重阴影

### 3. Visual Target

- 两类控件都要更像同一套设计语言中的“细工具控件”
- 在抽屉内不喧宾夺主，优先服务信息层级
- 保持可点击区域稳定，不牺牲可用性

## Testing

- `ParameterDrawer` 测试覆盖：
  - refined toggle hook 存在
  - refined counter hook 存在
  - refined counter step hook 存在
