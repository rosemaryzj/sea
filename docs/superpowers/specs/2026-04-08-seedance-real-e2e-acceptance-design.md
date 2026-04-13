# Seedance Real E2E Acceptance Design

## Goal

对当前 Seedance 系统做一次真实链路验收，覆盖：

- 纯文生视频
- 参考生成
- 首尾帧生成
- 任务轮询完成
- 历史结果展示
- 视频转存到 TOS
- 数据库地址回写

本次验收目标不是继续开发新功能，而是证明现有前后端和持久化链路在真实环境下可用。

## Scope

### In Scope

- 使用真实火山 API Key 发起任务
- 请求模型统一使用 `Doubao-Seedance-2.0`
- 若账号侧未开通，则记录清晰错误，不再接受自动模型回落
- 使用本地图片素材：
  - 参考生成：`/Users/evil.zhang/Downloads/homefacilityFrame1.jpg`
  - 首帧：`/Users/evil.zhang/Downloads/tback.jpeg`
  - 尾帧：`/Users/evil.zhang/Downloads/homebg11.jpg`
- 至少对一条成功任务执行转存并确认数据库、前端状态同步变化

### Out of Scope

- 不改 UI
- 不新增业务功能
- 不顺手做结构重构
- 不做批量清理历史数据

## Acceptance Strategy

采用“接口直测 + 浏览器复核”的混合验收方式。

### Why This Approach

- 纯浏览器方式最贴近用户，但任务等待时间长，失败时定位成本高
- 纯接口方式最稳定，但无法证明前端最终可用
- 混合方式可以把“任务执行正确”和“页面展示正确”同时覆盖，且定位效率最高

## Test Matrix

### Case 1: 纯文生

- 输入：文本 prompt
- 期望：
  - 创建任务成功
  - 最终轮询到 `succeeded`
  - `result_video_url` 非空
  - `model` 为请求模型
  - `executed_model` 记录真实执行模型

### Case 2: 参考生成

- 输入：
  - 上传 `homefacilityFrame1.jpg`
  - 使用返回的素材 URL 创建任务
- 期望：
  - 素材上传成功
  - 创建任务成功
  - 最终轮询到 `succeeded`
  - 历史记录可见该条结果

### Case 3: 首尾帧

- 输入：
  - 上传 `tback.jpeg`
  - 上传 `homebg11.jpg`
  - 分别作为 `first_frame_url` / `last_frame_url`
- 期望：
  - 两张素材上传成功
  - 创建任务成功
  - 最终轮询到 `succeeded`
  - 返回结果可播放

### Case 4: 转存

- 对至少一条成功任务执行 `persist`
- 期望：
  - 接口返回成功
  - `result_video_url` 更新为 TOS 永久地址
  - `persistent_object_key` 非空
  - `persistent_storage_provider = "tos"`
  - 前端结果卡片显示 `已转存`

## Execution Flow

1. 启动本地后端服务
2. 登录探活，确认 API Key 可用
3. 校验数据库迁移已完成
4. 执行纯文生任务并轮询
5. 执行参考生成任务并轮询
6. 执行首尾帧任务并轮询
7. 对至少一条成功任务执行转存
8. 使用浏览器登录 `/login`
9. 跳转 `/app` 后确认：
   - 历史结果存在
   - 已转存任务显示 `已转存`
   - 页面可见 `退出`

## Success Criteria

本次验收成功需要同时满足：

- 三类任务都能提交
- 至少一条任务能在验收窗口内完成并获得视频结果
- 参考生成和首尾帧链路能走通到提交完成
- 至少一条成功结果能转存到 TOS
- 数据库永久地址字段正确更新
- 浏览器页面能正确展示结果和已转存状态

## Failure Handling

- 若 `Doubao-Seedance-2.0` 未开通：
  - 记为“请求失败，模型未开通”
  - 保留错误信息用于验收结论
- 若生成失败：
  - 保留失败结果并记录接口响应 / 数据库状态
  - 不静默重试
- 若生成超时：
  - 标记为“未在验收窗口内完成”
  - 不直接判定逻辑错误
- 若转存失败：
  - 不删除原始结果
  - 保留失败信息用于定位

## Deliverables

验收结束后输出一份结果表，包含：

- 用例类型
- 请求模型
- 实际执行模型
- 任务 ID
- 最终状态
- 结果视频地址
- 是否转存成功
- 前端是否正确展示

## Constraints

- 当前目录不是 git 仓库，本次只落文档，不做 commit
- 不使用前端直连火山，仍由本地 Gin 服务代理
