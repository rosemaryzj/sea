# Seedance Typography Hierarchy Refinement Design

## Goal
在不调整主结构和业务逻辑的前提下，统一登录页与主工作区的字体气质、字号层级、灰阶与间距节奏，让页面从“组件拼装感”收敛为“精致编辑感”。

## Scope
本轮只处理视觉排版，不改交互流程、不改接口、不调整主要布局骨架。

涉及区域：
- 登录页标题与表单文字层级
- 主工作区结果卡片的标题、标签、提示词、状态、token、操作文案
- 共享操作文字的字号/字重/字距统一

不在本轮范围：
- 结果区整体双栏重排
- 播放器结构重做
- 对话气泡结构重做
- topbar 布局结构调整

## Approved Direction
### 1. 登录页
- 保持当前结构
- 标题继续保留更有气质的“编辑感”风格
- 副信息减量，避免比标题更抢眼
- 输入标签、错误文案、按钮文字统一到同一套产品化正文体系

### 2. 主工作区字体体系
- 只保留三层视觉层级：
  - 一级：结果标题 / 关键状态
  - 二级：提示词正文 / 主要信息
  - 三级：参数 tag / 时间 / token / 次级操作
- 使用系统字体栈为主：`SF Pro Text`, `PingFang SC`, `Hiragino Sans GB`, `Noto Sans SC`, `Microsoft YaHei UI`, `sans-serif`
- 通过字重、字距、透明度与灰阶建立层级，避免再引入更多字号档位

### 3. 结果卡片排版
- “视频结果”标题更稳、更清晰，作为结果卡片视觉起点
- metadata tag 进一步轻量化，减少组件感
- 提示词正文更像对话内容，不像说明文字
- token、fallback、尾帧等辅助信息降级为次级层，不与主内容争抢视线

### 4. 操作文案
- 下载、收藏、重新编辑、重新生成、删除、操作 trigger 统一文字规则
- hover 只做色阶和极轻微位移变化，不形成新的视觉语言
- 弹层/按钮/trigger 之间字体气质保持完全同源

## File Targets
- `web/src/components/auth/LoginForm.tsx`
- `web/src/components/results/PromptMessage.tsx`
- `web/src/components/results/ResultMessage.tsx`
- `web/src/components/topbar/TopBar.tsx`（仅在必要时统一少量共享 class，不调整结构）
- `web/src/styles/layout.css`
- `web/src/pages/LoginPage.test.tsx`
- `web/src/components/results/PromptMessage.test.tsx`
- `web/src/components/results/ResultMessage.test.tsx`

## Acceptance Criteria
- 登录页标题气质更强，但输入、按钮、错误提示不显突兀
- 结果卡片内所有文本都能明确归入主标题 / 正文 / 次级信息三层之一
- 参数 tag、token、尾帧、操作按钮不再显得比提示词正文更抢眼
- 结果卡片不同区域的字号与字重规则一致，不再出现“同级信息不同风格”的情况
- 不引入新的业务回归，现有测试与构建继续通过
