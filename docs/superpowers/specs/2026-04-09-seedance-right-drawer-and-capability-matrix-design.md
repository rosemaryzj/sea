# Seedance Right Drawer And Capability Matrix Design

## Goal

把模型参数抽屉改回右侧展开且无遮罩，同时把参数面板升级为“能力矩阵驱动”：所有核心字段都固定展示，由模型 + 生成方式决定字段是可编辑还是置灰展示，并把当前缺失的官方字段语义补齐到前后端请求映射中。

## Source Of Truth

本设计基于 2026-04-09 核对的官方一手来源：

- Seedance 视频生成 API：`https://www.volcengine.com/docs/82379/1520757?lang=zh`
- 火山 Go SDK `arkruntime` 内容生成请求结构：`github.com/volcengine/volcengine-go-sdk/service/arkruntime/model/content_generation.go`

核对结果：

- SDK 的 `CreateContentGenerationTaskRequest` 已直接支持：
  - `return_last_frame`
  - `service_tier`
  - `execution_expires_after`
  - `generate_audio`
  - `camera_fixed`
  - `watermark`
  - `seed`
  - `resolution`
  - `ratio`
  - `duration`
  - `tools`
- SDK 中 `tools` 使用 `ContentGenerationTool`，`web_search` 为工具类型之一
- 官方文档明确：
  - `generate_audio` 默认 `true`
  - `return_last_frame` 默认 `false`
  - `execution_expires_after` 是任务超时字段，默认 `172800` 秒，范围 `[3600, 259200]`
  - `tools` 仅 `Seedance 2.0 / 2.0 fast` 支持；`web_search` 会增加时延
  - `camera_fixed`、`watermark` 属于官方支持的视频参数，但不同模型支持范围不同，需按模型能力约束

## Problem Statement

当前实现存在 4 个问题：

1. 参数抽屉仍是左侧且带遮罩，不符合当前交互要求
2. 参数面板只展示“当前支持”的一部分字段，缺失 `watermark`、`camera_fixed`、联网搜索、超时等完整参数视图
3. 能力约束还是旧的保守映射，导致 UI、请求构造、能力说明不一致
4. “超时时间”在 UI 中是产品语义，但真正请求字段应映射为官方 `execution_expires_after`

## Scope

### Included

- 把参数抽屉改为右侧展开、无遮罩、不阻塞主页面交互
- 参数面板固定展示完整字段组：
  - 生成数量
  - 生成音频
  - 添加水印
  - 固定镜头
  - 返回尾帧
  - 联网搜索
  - 超时时间
  - 随机种子
- 为每个字段增加次级说明文案
- 建立前后端统一 capability matrix，按模型 + 生成方式控制：
  - 是否支持
  - 默认值
  - 可选值范围
- 扩展前端请求类型、后端 handler/service/provider 输入，补齐 `web_search`、`execution_expires_after` 映射
- 请求构造仍保持“只透传当前能力支持的字段”
- 对不支持字段采取“可见但置灰”的 UI 策略

### Excluded

- 不改聊天页其余布局
- 不改任务列表、收藏、轮询、播放器逻辑
- 不做新的模型接入
- 不在这一轮处理能力数据改为远端动态拉取

## Design

### 1. Right Drawer Without Mask

- 保持现有自定义 `aside` 抽屉结构，不切 PrimeReact Sidebar
- 抽屉类名从 `parameter-drawer--left` 改为 `parameter-drawer--right`
- 删除 backdrop 点击层，左侧页面保持可见且可操作
- 抽屉仍保留关闭按钮和 ESC 关闭能力
- 页面层级只保证抽屉覆盖在内容右侧，不影响 topbar 和主内容的可点击性

### 2. Capability Matrix As Single Source Of Truth

在前端 `modelCapabilities` 和后端 `ModelCapabilityService` 同时扩展统一能力字段：

- `supportsGenerateAudio`
- `supportsWatermark`
- `supportsReturnLastFrame`
- `supportsCameraFixed`
- `supportsWebSearch`
- `supportsExecutionTimeout`
- `defaultExecutionTimeout`
- `supportedExecutionTimeouts`

能力矩阵规则：

- 字段是否“展示”：固定展示，不再按支持与否隐藏
- 字段是否“可编辑”：由 capability 决定
- 字段默认值：由 capability + 默认参数工厂决定
- 字段是否真正进入请求：由 capability 决定

### 3. Parameter Field Semantics

#### 添加水印
- UI 标签：`添加水印`
- 说明：`为生成视频附加平台水印；是否生效取决于当前模型能力`
- 请求字段：`watermark`
- 不支持时：置灰展示，值固定为 `false`

#### 固定镜头
- UI 标签：`固定镜头`
- 说明：`限制镜头移动，生成更稳定的画面`
- 请求字段：`camera_fixed`
- 不支持时：置灰展示，值固定为 `false`

#### 联网搜索
- UI 标签：`联网搜索`
- 说明：`允许模型按需搜索互联网信息，会增加生成时延`
- UI 参数名仍叫“联网搜索”，请求层映射为 `tools=[{type:"web_search"}]`
- 仅 2.0 / 2.0 fast 支持；2.0 fast 固定置灰

#### 超时时间
- UI 标签：`超时时间`
- 说明：`任务超时后自动终止并标记为 expired`
- UI 内部仍使用 `timeout` 语义，便于表单处理
- 请求字段映射为 `execution_expires_after`
- 默认值使用 `172800`
- 可选值使用一组离散值，避免自由输入带来的无效值
- 这一轮 UI 使用：`3600 / 7200 / 21600 / 43200 / 86400 / 172800 / 259200`

### 4. Frontend Type And Request Mapping

前端扩展：

- `GenerationParams` 新增：
  - `webSearch?: boolean`
  - `timeout?: number`
- `CreateVideoTaskRequest` 新增：
  - `web_search?: boolean` 仅作为前后端内部请求语义过渡字段
  - `execution_expires_after?: number`

`buildTaskRequestPayload` 规则：

- 若支持 `webSearch` 且启用：
  - 前端给后端发送 `web_search: true`
- 若支持超时：
  - 前端给后端发送 `execution_expires_after: params.timeout`
- 若不支持：
  - 对应字段不透传

### 5. Backend Request Mapping

后端扩展链路：

- `video_task_handler.go`
  - 允许读取 `web_search`
  - 允许读取 `execution_expires_after`
- `service.CreateVideoTaskInput`
  - 增加同名字段
- `volc.CreateVideoTaskInput`
  - 增加：
    - `WebSearch bool`
    - `ExecutionExpiresAfter int64`
- `volc.Client.CreateVideoTask`
  - `ExecutionExpiresAfter` 直接映射到 SDK 的 `ExecutionExpiresAfter`
  - `WebSearch` 为 `true` 时，向 `req.Tools` 填入 `[]*ContentGenerationTool{{Type: ToolTypeWebSearch}}`

说明：
- 后端不直接信任前端字段可用性，仍可继续使用能力矩阵/归一化结果做兜底
- 若未来需要减少前后端字段重复，可再把 `web_search` 从 API DTO 收敛成更底层的 `tools` 结构；这一轮不扩展 API 复杂度

### 6. Drawer UI Strategy For Unsupported Fields

- 字段始终可见
- 不支持时：
  - 控件不可点击
  - 整体降低透明度
  - 保留字段名和说明
  - 说明尾部增加 `当前模型/模式不支持`
- 已支持时：
  - 正常交互
  - 使用当前抽屉视觉语言

这样用户能知道“有这个参数，但这次组合不能用”，而不是误以为系统漏了字段。

## Testing

### Frontend

- `ParameterDrawer` 测试覆盖：
  - 右侧 class、生效时无遮罩节点
  - 不支持字段可见但置灰
  - 支持字段可切换
  - `联网搜索` / `超时时间` 说明文案存在
- `taskRequest` 测试覆盖：
  - 支持时透传 `execution_expires_after`
  - 支持时透传 `web_search`
  - 不支持时不透传
- `modelCapabilities` 测试覆盖：
  - 新 capability 默认值与能力约束正确

### Backend

- handler/service/provider 测试覆盖：
  - `web_search`、`execution_expires_after` 可以从请求进入 provider
  - 开启 `web_search` 时 provider 生成 `tools=[{type:web_search}]`
  - `execution_expires_after` 正确映射到 SDK 请求

### Verification

- `cd web && npx vitest run`
- `cd web && npm run build`
- `go test ./...`
