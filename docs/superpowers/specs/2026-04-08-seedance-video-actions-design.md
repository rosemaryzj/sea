# Seedance Video Actions Design

## Goal

补齐历史结果卡片的可操作能力，并把当前临时视频地址转成可长期播放/下载的 TOS 永久地址。范围包含：

- 历史结果卡片新增 `转存` / `删除`
- 转存后更新数据库中的 `result_video_url`
- 删除历史结果时同步删除 TOS 永久文件
- 补齐登录页、顶部栏、参数抽屉的本轮精修

## Constraints

- 保持现有 React + Vite + PrimeReact 前端结构，不重做页面架构
- 保持现有 Gin + MySQL + TOS 后端结构，不引入额外服务
- 所有大模型请求仍由本机后端代理发起，前端不直连火山
- 删除语义采用已确认方案：数据库记录 + TOS 永久文件一起删除；若 TOS 删除失败则保留数据库记录

## Frontend Design

### Result Card Actions

在成功结果卡片底部动作区保留 `重新生成`，并新增：

- `转存`：仅在成功任务且当前结果地址仍为临时地址时展示；点击后进入 loading，成功后按钮替换成 `已转存`
- `删除`：删除整条历史卡片；删除中禁用该卡片动作按钮；成功后从结果流移除

前端不猜测 TOS 细节，只依赖后端返回的新任务实体。

### UI Polish

- 登录页输入框尺寸压回接近参考页的单行高度，并保留淡紫 focus ring
- 登录页背景加入轻量网格，避免纯渐变过空
- 顶部 `退出登录` 收口成 `退出`
- `重新生成` 文案字号和 `预览地址` 对齐
- 参数抽屉的数量加减器尺寸压回与周围控件一致

## Backend Design

### Persist Flow

新增 `POST /api/v1/video-tasks/:id/persist`：

1. 查任务
2. 校验当前任务已成功且存在 `result_video_url`
3. 若地址已是本系统 TOS 永久地址，直接返回当前任务
4. 服务端下载当前视频内容
5. 上传到配置中的 TOS bucket，key 使用 `seedance/videos/...`
6. 更新数据库任务记录：
   - `result_video_url` 替换为永久地址
   - 增加 TOS object key 字段用于后续删除
7. 返回更新后的任务

### Delete Flow

新增 `DELETE /api/v1/video-tasks/:id`：

1. 查任务
2. 如果存在永久 TOS object key，则先删 TOS 对象
3. TOS 删除成功后再删数据库记录
4. 若 TOS 删除失败，接口返回错误，数据库记录不删

## Data Model Changes

给 `video_tasks` 增加持久化跟踪字段：

- `persistent_object_key`
- `persistent_storage_provider`

当前只写入 `tos`，但字段命名保留后续扩展空间。

## Error Handling

- 转存时下载临时地址失败：返回 502/500 语义错误，不改数据库
- 转存时 TOS 上传失败：返回 500，不改数据库
- 删除时 TOS 删除失败：返回 500，不删数据库
- 删除时若仅为临时地址且未转存：允许直接删数据库

## Testing

前端：

- 结果卡片成功态展示 `转存` / `删除`
- 转存成功后切换为 `已转存`
- 删除成功后卡片从结果流移除
- UI 文案调整有对应回归测试

后端：

- handler/service/repo 分层测试覆盖转存成功
- 覆盖删除成功
- 覆盖 TOS 删除失败时数据库不删
- 覆盖已永久地址重复转存直接返回
