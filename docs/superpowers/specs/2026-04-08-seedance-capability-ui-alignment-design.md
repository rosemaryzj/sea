# Seedance Capability And UI Alignment Design

## Goal

把前端的模型参数面板和输入工作区校正到更接近火山官方当前能力集合，去掉已经确认不准确的参数暴露，同时完成本轮 3 个 UI 调整：

- 顶部退出按钮改为红色图标文字 `Logout`
- 登录页输入框和卡片放大一档
- 提示词输入区默认收起到 2-3 行预览，hover / focus 时带动画展开

## Source Of Truth

本设计基于 2026-04-08 核对的火山官方文档：

- Seedance 2.0 API 参考：`https://www.volcengine.com/docs/82379/1520757?lang=zh`
- Seedance 输出视频格式 / 模型能力：`https://www.volcengine.com/docs/82379/1366799?lang=zh`

当前前端里存在几处不准确实现：

- `费用预估` 为前端本地启发式公式，不是官方计费接口
- `2K` 分辨率不应继续暴露
- `Doubao-Seedance-2.0` / `Doubao-Seedance-2.0-fast` 不应提供 `1080p`
- `ratio` 默认值不应继续固定为 `16:9`
- 当前部分参数会被前端透传，但不一定被所选模型支持

## Scope

### Included

- 建立前端静态 capability map，按模型驱动参数选项和默认值
- 调整参数面板文案，把“费用预估”改为“本地预估”语义
- 模型切换时自动纠偏当前参数到可用值
- 请求构造时只发送当前模型支持的参数字段
- 改造顶部 `Logout` 按钮
- 放大登录页输入框和卡片尺寸
- 为提示词输入区增加收展动画和 collapsed 默认态

### Excluded

- 不新增后端 capability endpoint
- 不接入官方价格接口
- 不修改当前任务轮询、转存、历史记录逻辑
- 不扩展新的模型或新的生成模式

## Design

### 1. Frontend Capability Map

- 在前端新增一份显式模型能力配置，以模型 value 为 key
- 每个模型声明：
  - `defaultResolution`
  - `supportedResolutions`
  - `defaultRatio`
  - `supportedRatios`
  - `supportsGenerateAudio`
  - `supportsWatermark`
  - `supportsReturnLastFrame`
  - `supportsCameraFixed`
- 这一层只做前端行为约束，不负责生成最终业务真相；但在当前阶段它能明显减少“界面允许，接口忽略”的错误体验

#### Initial Capability Rules

- `Doubao-Seedance-2.0`
  - 分辨率：`480p` / `720p`
  - 默认 ratio：`adaptive`
- `Doubao-Seedance-2.0-fast`
  - 分辨率：`480p` / `720p`
  - 默认 ratio：`adaptive`
- `Doubao-Seedance-2.0-fast`
  - 分辨率：`480p` / `720p` / `1080p`
  - 默认 ratio：`adaptive`
- 全部去掉 `2K`
- `ratio` 选项补齐 `adaptive` 和 `21:9`

### 2. Parameter Correction On Model Change

- 用户切换模型时，前端用 capability map 重新校正当前参数
- 若当前 `resolution` 不在目标模型允许集合中，回退到该模型默认分辨率
- 若当前 `ratio` 不在目标模型允许集合中，回退到该模型默认 ratio
- 若某个 toggle 对当前模型不支持，则置回 `false`
- `count` 不变，因为它是前端批量创建任务控制，不是模型原生参数

### 3. Request Construction

- `buildTaskRequest` 只发送当前模型明确支持的字段
- 不支持的字段不再透传到后端
- 目标是减少“表面可配、实际无效”的组合

### 4. Local Estimate Copy

- 把 UI 中的“费用预估”改成“本地预估”
- 增加短说明：基于前端规则估算，非官方计费
- 保留当前本地估算函数，但视觉和命名都不再伪装成官方价格

### 5. Topbar Logout UI

- 顶部右侧按钮改为红色细字体图标按钮
- 文案固定为 `Logout`
- 保留现有退出行为，不改业务逻辑
- 风格上弱化胶囊感和大按钮感

### 6. Login Page Sizing

- 登录卡片整体放大一档
- 输入框为单行，但提高高度、加宽宽度
- 保持当前淡紫色 focus 边框语言，不增加冗余说明文字

### 7. Prompt Composer Collapse / Expand

- 提示词输入区默认处于 collapsed 状态
- 即使已有内容，默认也只保留约 2-3 行可预览高度
- 当 hover 到输入区或 focus 进入 textarea 时，平滑展开到完整编辑高度
- 动画只处理高度、阴影和边框细节，避免夸张效果
- 移动端不依赖 hover，focus 仍可展开

## Testing

- 为 capability map 和参数纠偏增加单测
- 为请求构造只发送支持字段增加单测
- 为顶部 `Logout` 文案和样式 hook 增加断言
- 为 prompt composer collapsed / expanded hook 增加断言
- 完整验证至少包含：
  - `cd web && npm test`
  - `cd web && npm run build`
