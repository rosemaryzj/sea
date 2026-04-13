# Seedance Counter Control Second Refinement Design

## Goal

继续收薄参数抽屉里的生成数量加减器，保留可点击感，但明显降低默认组件库的按钮感和拼装感。

## Scope

- 只处理参数抽屉中的 `count` 加减器
- 继续优化：
  - 外层容器边框和阴影
  - `+ / -` 按钮的图标线条感、背景和 hover
  - 中间数字区与两侧按钮的层级统一
- 不修改：
  - toggle 开关
  - 其它输入控件
  - 交互逻辑、参数边界、文案结构

## Visual Direction

### 1. Retain Clickability

- 保留当前大体尺寸级别，避免控件被压到难点
- 仍然要让用户感知它可加减，但这个感知来自细节，而不是重背景和重阴影

### 2. Thin the Step Buttons

- `+ / -` 按钮继续减弱底色存在感
- 图标视觉更细、更收敛
- hover 只保留极弱的雾面提亮，不出现明显按钮高亮

### 3. Unify the Middle Value Cell

- 中间数字区和左右按钮要更像同一条工具条
- 通过更淡的边界、更轻的底色和更统一的圆角减少“拼起来”的感觉

## Success Criteria

- 加减器仍然一眼可用
- 与抽屉中的其它轻量控件语言更一致
- 相比当前版本，默认 PrimeReact 的按钮感进一步下降

## Testing

- `ParameterDrawer` 测试继续覆盖 refined counter 相关 hook
- 本轮最少验证：
  - `cd web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
  - `cd web && npm test`
  - `cd web && npm run build`
