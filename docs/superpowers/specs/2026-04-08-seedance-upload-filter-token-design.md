# Seedance Upload, Filter, and Token Design

## Goal

修复参考生成与首尾帧的素材上传 / 创建任务链路，补齐历史记录筛选能力，加入任务级 token 展示与持久化，并把底部提示词输入区改为默认收缩、悬停柔和展开的交互。

## Scope

### Included

- 修复参考生成的图片 / 视频 / 音频上传与创建请求组装
- 修复首尾帧的首帧 / 尾帧上传、展示与创建请求组装
- 刷新后恢复已成功创建到后端的任务记录
- 历史记录顶部筛选：
  - 仅看收藏（等价于已转存）
  - 视频模型
  - 生成日期快捷范围
- 默认只展示最近 1 天的记录
- 记录并展示任务 token：
  - 实际 token 优先
  - 估算 token 兜底
- 底部输入框默认收缩，hover / focus 展开

### Excluded

- 不持久化前端未提交成功的本地文件草稿
- 不做完整日历面板筛选
- 不新增独立“收藏”动作；本轮直接把“已转存”视为收藏
- 不重做整体页面架构

## Problem Summary

### 1. 上传链路问题

- 参考生成当前素材上传后创建任务失败，且刷新后由于未入库记录不可恢复
- 首尾帧当前只稳定看到尾帧，首帧上传状态丢失，导致创建请求缺字段
- 前端上传框当前存在交互失效问题：图片 / 视频 / 音频 / 首尾帧选择器在页面上无法稳定触发文件选择或选中文件后不进入可见状态

### 2. 历史检索缺失

- 顶部缺少官方风格的历史筛选入口
- 当前历史列表没有“仅看已转存”和时间范围过滤

### 3. 输入区占位过大

- 底部输入框长期维持较高高度，压缩了结果区可视空间

### 4. Token 信息缺失

- 卡片与数据库中都没有任务 token 结果，无法在刷新后继续展示成本信息

## Architecture

### Backend

- 在 `video_tasks` 数据模型、迁移和 MySQL repo 上扩展任务级筛选字段和 token 字段
- `GET /api/v1/video-tasks` 新增筛选参数，由后端直接过滤
- `POST /api/v1/video-tasks` 在入库时落当前模式、素材 JSON、估算 token
- 轮询和持久化更新时，如果 provider 返回 usage，则回写实际 token 和展示 token

### Frontend

- 上传逻辑从“按 kind 推 usage”改成“按 slot 推 usage / 语义”
- 修正上传控件交互层，确保上传框本身可以稳定触发文件选择，并在选中文件后立即进入前端状态
- 创建任务前增加模式前置校验：
  - `reference`：prompt 非空即可，素材可选
  - `frame`：首帧、尾帧都必须存在
- 历史列表查询状态放在 `AppPage`
- 顶部增加轻量筛选控件，变更后重新请求任务列表
- 结果卡片展示 `displayTokens`
- 输入框新增收缩 / 展开状态机，默认收缩、hover / focus 柔和展开

## Data Model

### Database Additions

在 `video_tasks` 上新增：

- `mode`：`reference` / `frame`
- `video_urls_json`
- `audio_urls_json`
- `estimated_tokens`
- `actual_tokens`
- `display_tokens`

推导字段：

- 收藏态不单独存布尔值，直接由 `persistent_object_key != ''` 推导

### Task JSON

后端返回的任务结构补充：

- `mode`
- `video_urls_json`
- `audio_urls_json`
- `estimated_tokens`
- `actual_tokens`
- `display_tokens`

## API Design

### Upload Asset

继续使用：

- `POST /api/v1/assets`

上传使用语义改为按槽位明确映射：

- 参考生成：
  - 图片 -> `reference`
  - 视频 -> `reference`
  - 音频 -> `reference`
- 首尾帧：
  - 首帧 -> `first-frame`
  - 尾帧 -> `last-frame`

后端资产服务需放开内容类型校验：

- `reference` 支持 `image/*`、`video/*`、`audio/*`
- `first-frame`、`last-frame` 仅支持 `image/*`

### Create Video Task

继续使用：

- `POST /api/v1/video-tasks`

后端在创建时：

- 保存 `mode`
- 保存 `image_urls_json`、`video_urls_json`、`audio_urls_json`
- 保存 `estimated_tokens`
- 初始化 `display_tokens = estimated_tokens`

### List Video Tasks

扩展：

- `GET /api/v1/video-tasks?limit=10&status=&model=&favorite_only=1&time_range=1d`

支持的 `time_range`：

- `1d`
- `today`
- `yesterday`
- `3d`
- `7d`
- `14d`

默认前端行为：

- 首次进入页面默认带 `time_range=1d`

## Token Rules

### Estimated Tokens

继续使用本地规则估算，作为兜底值。

### Actual Tokens

- 如果火山侧返回 usage，则解析并落库
- 如果当前模型 / 接口未返回 usage，则保持为空

### Display Tokens

- 若 `actual_tokens > 0`，则 `display_tokens = actual_tokens`
- 否则 `display_tokens = estimated_tokens`

卡片文案：

- 有实际值：`实际消耗 xxx Tokens`
- 无实际值：`预估消耗 xxx Tokens`

## UI Design

### Header Filters

在顶部右侧新增三组轻量筛选：

- `仅看收藏`
- `视频模型`
- `生成日期`

默认值：

- `仅看收藏 = false`
- `视频模型 = 全部`
- `生成日期 = 最近 1 天`

### Prompt Composer

- 默认态压缩为低高度输入带
- `hover` 或 `focus-within` 时展开
- 有内容时保持半展开，避免突兀塌缩
- 动画使用 `max-height + opacity + transform`

### Error Feedback

- 上传失败：显示明确提示，不清掉已成功素材
- 创建失败：保留 prompt 和已选素材，允许立即修正重试
- 首尾帧缺少任一帧：前端直接拦截并提示

## Testing Strategy

### Backend

- 资产上传测试：
  - `reference` 接受图片 / 视频 / 音频
  - `first-frame` / `last-frame` 仅接受图片
- 任务创建测试：
  - `video_urls`、`audio_urls`、`first_frame_url`、`last_frame_url` 全部转发
  - mode 与 token 初始值落库
- 任务列表测试：
  - `favorite_only`
  - `model`
  - `time_range`

### Frontend

- 上传测试：
  - 上传框点击 / 文件选择后能进入前端状态
  - 参考生成三类素材都能进入请求
  - 首尾帧两类素材都能进入请求
- 页面测试：
  - 默认列表只拉最近 1 天
  - 顶部筛选变更会触发带查询参数的新请求
- 输入区测试：
  - 默认收缩
  - hover / focus 展开
- 结果卡片测试：
  - 有实际 token 时显示实际
  - 无实际 token 时显示预估

## Risks

- 现有资产上传服务只支持图片，放开到视频 / 音频后需要避免破坏首尾帧图片约束
- 当前 provider usage 字段如果格式不稳定，token 解析要做保守兜底
- 输入框收缩动画如果和 autoResize 叠加不好，容易出现高度跳动
- 上传框如果同时受 `label/input` 结构、样式层级和收缩态动画影响，修复时需要先定位是 DOM 交互问题还是视觉层遮挡问题

## Implementation Notes

- 上传 bug 优先修正真实数据流，不通过 UI 层打补丁规避
- 历史筛选优先后端过滤，不在前端对已加载列表做二次猜测
- 收藏筛选先直接等价于“已转存”，避免额外收藏表和交互复杂度
