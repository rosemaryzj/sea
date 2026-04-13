# Seedance Model Dropdown Panel Refinement Design

## Goal

把顶部模型下拉面板继续收口成更接近官方的轻薄列表感，削弱卡片感和组件感，只保留极克制的 hover / active 层次。

## Scope

- 收敛模型下拉面板容器的边框、阴影和圆角存在感
- 把模型 item 从“卡片感”压成更接近“列表感”
- 收敛 item 的 hover、active、badge、勾选和左侧竖线
- 不改模型切换逻辑，不改 header trigger，不改 drawer

## Design

### 1. Panel Container

- 面板整体边框更淡，阴影更浅
- 圆角保留，但不再显得厚重
- 内边距略减，让内容更像悬浮列表而不是独立卡片

### 2. Model Items

- item 基础态尽量接近透明背景
- hover 只出现非常淡的底色与更细的左侧竖线
- active 态只比 hover 再强半级，不形成明显整块高亮
- item 高度、左右 padding 再压一档
- 保持当前列表结构和点击区域，不改交互逻辑

### 3. Badge And Check

- badge 更小、更薄、更淡
- 勾选 icon 尺寸更小，灰度更轻
- badge 和勾选都只作为辅助信息，不能抢模型名层级

### 4. Typography

- 模型名字体更接近顶部 trigger 的精细感
- 保持清晰，但避免粗重
- 列表整体行距更克制

## Testing

- `TopBar` 打开面板后测试覆盖：
  - 新的轻量 panel shell class 存在
  - item 紧凑 class 存在
  - badge 轻量 class 存在
  - check 轻量 class 存在
  - 左侧竖线 class 仍存在但结构更轻
