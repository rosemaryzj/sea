# Seedance Real E2E Acceptance Results

## Environment

- Date: 2026-04-08
- Backend: local `go run ./cmd/server`
- Database: `seedance.video_tasks`
- Browser verification: Playwright headless
- Screenshot: `/tmp/seedance-real-acceptance.png`

> Note: this document records an early historical acceptance run. As of 2026-04-10, the codebase no longer performs automatic model fallback.

## Summary

- 纯文生：成功
- 参考生成：失败，根因已定位为当前账号能力边界
- 首尾帧：成功
- 转存 TOS：成功
- 前端历史页展示：成功

## Acceptance Table

| Case | Requested Model | Executed Model | Task ID | Final Status | Result URL | Persist | Frontend |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 纯文生 | `Doubao-Seedance-2.0` | `Doubao-Seedance-2.0-fast` | `e6c25dbd-42c6-4a47-a677-acdef2fe9ea2` | `succeeded` | `https://rosemary001.tos-cn-beijing.volces.com/seedance/videos/2026/04/08/1775629273777086000.mp4` | success | visible + `已转存` |
| 参考生成 | `Doubao-Seedance-2.0` | `Doubao-Seedance-2.0` | `ea93d716-ff9e-4cf7-b839-2f1637bb29c5` | `failed` | none | not run | not available |
| 首尾帧 | `Doubao-Seedance-2.0` | `Doubao-Seedance-2.0-fast` | `f669fd7b-5b4f-4bf5-a428-eef87983d40a` | `succeeded` | temp preview url returned | not run | visible |

## Detailed Findings

### 1. 纯文生

- 请求模型：`Doubao-Seedance-2.0`
- 实际执行：历史记录来自旧链路，当前代码已取消自动模型回落
- Provider task id: `cgt-20260408141902-lkj87`
- 最终状态：`succeeded`
- 转存结果：
  - `result_video_url` 已切到永久地址
  - `persistent_object_key = seedance/videos/2026/04/08/1775629273777086000.mp4`
  - `persistent_storage_provider = tos`

### 2. 参考生成

- 请求模型：`Doubao-Seedance-2.0`
- 数据库任务：`ea93d716-ff9e-4cf7-b839-2f1637bb29c5`
- 最终状态：`failed`
- 直接失败原因：
  - `ModelNotOpen`
  - 当前账号未开通 `doubao-seedance-2-0-260128`

#### Root Cause Investigation

为确认参考生成失败是否来自账号能力边界，做了最小对照验证：

- 直接改用 `Doubao-Seedance-2.0-fast` 发同样的参考生成请求
- 返回：
  - `InvalidParameter`
  - `task_type r2v does not support model doubao-seedance-2-0-fast-260128`

#### Conclusion

当前账号下：

- `2.0` 参考生成不可用：因为模型未开通
- `2.0-fast` 不能完成当前参考生成：因为不支持当前 `r2v` 任务类型

所以这条链路的失败不是前后端实现错误，而是当前账号模型能力边界。

### 3. 首尾帧

- 请求模型：`Doubao-Seedance-2.0`
- 实际执行：历史记录来自旧链路，当前代码已取消自动模型回落
- Provider task id: `cgt-20260408141530-qnm5h`
- 最终状态：`succeeded`
- 返回了临时视频预览地址
- 前端历史区可见该结果

## Frontend Verification

Playwright 实际验证结果：

- 登录页可正常输入 API Key 并跳转 `/app`
- `/app` 页面可见 `退出`
- 页面可见至少 1 个 `已转存`
- 页面可见本次真实验收的纯文生 prompt
- 页面可见本次真实验收的首尾帧 prompt

验证输出：

- `url = http://127.0.0.1:8080/app`
- `exit = 1`
- `persisted = 2`
- `prompt_counts = [1, 2]`

## Database Verification

已确认纯文生任务 `e6c25dbd-42c6-4a47-a677-acdef2fe9ea2` 在数据库中为：

- `status = succeeded`
- `executed_model = Doubao-Seedance-2.0-fast`
- `result_video_url = https://rosemary001.tos-cn-beijing.volces.com/seedance/videos/2026/04/08/1775629273777086000.mp4`
- `persistent_object_key = seedance/videos/2026/04/08/1775629273777086000.mp4`
- `persistent_storage_provider = tos`

## Final Verdict

### Passed

- 登录与会话
- 纯文生真实生成
- 首尾帧真实生成
- 历史链路中存在自动模型回落
- 视频转存到 TOS
- 数据库永久地址回写
- 前端结果展示与已转存状态

### Blocked by Account Capability

- 参考生成

不是代码链路错误，而是账号当前未开通 `Doubao-Seedance-2.0`，且 `Doubao-Seedance-2.0-fast` 不支持当前参考生成所需的 `r2v` 任务类型。
