# Seedance Mode-Scoped Capability Matrix Design

## Goal

把 Seedance 能力源从“按模型一层配置”升级为“按模型 + 生成方式分层配置”，让参考生成和首尾帧在同一模型下拥有各自独立的参数能力、默认值、上传限制和请求过滤规则。

## Scope

### Included

- 后端 `/api/v1/models/capabilities` 返回模型级公共信息和模式级能力块
- 前端 capability 解析切换为 `models[].modes.reference` / `models[].modes.frame`
- `resolution`、`ratio`、`duration`、`count`、素材上传上限、各 toggle 支持位全部按模型 + 模式拆分
- 前端切模型或切模式时，参数直接重置到目标模型 / 目标模式的默认值
- 参数抽屉、上传区、请求过滤统一读取当前模式能力

### Excluded

- 不做火山侧实时账号开通探测
- 不做数据库持久化能力配置
- 不做新的路由拆分
- 不做 UI 风格重构

## API Design

### Route

- `GET /api/v1/models/capabilities`

### Response Shape

```json
{
  "models": [
    {
      "value": "Doubao-Seedance-2.0",
      "label": "Doubao-Seedance-2.0",
      "badge": "推荐",
      "meta": "260128",
      "modes": {
        "reference": {
          "default_resolution": "720p",
          "supported_resolutions": ["480p", "720p"],
          "default_ratio": "adaptive",
          "supported_ratios": ["adaptive", "16:9", "9:16"],
          "default_duration": 5,
          "supported_durations": [4, 5, 8],
          "max_count": 4,
          "asset_limits": {
            "image": 9,
            "video": 3,
            "audio": 3
          },
          "supports_generate_audio": true,
          "supports_watermark": false,
          "supports_return_last_frame": false,
          "supports_camera_fixed": true
        },
        "frame": {
          "default_resolution": "720p",
          "supported_resolutions": ["480p", "720p"],
          "default_ratio": "16:9",
          "supported_ratios": ["16:9", "9:16"],
          "default_duration": 5,
          "supported_durations": [4, 5],
          "max_count": 1,
          "asset_limits": {
            "first_frame": 1,
            "last_frame": 1
          },
          "supports_generate_audio": true,
          "supports_watermark": false,
          "supports_return_last_frame": true,
          "supports_camera_fixed": false
        }
      }
    }
  ]
}
```

### Modeling Rules

- 模型级字段只保留展示信息：`value`、`label`、`badge`、`meta`
- 所有会影响交互和请求构造的能力都进入模式级 `modes`
- `asset_limits` 由模式决定：
  - `reference` 模式使用 `image` / `video` / `audio`
  - `frame` 模式使用 `first_frame` / `last_frame`
- `max_count` 只表达当前模式允许的最大批量生成数，默认值仍单独由前端按 1 初始化

## Frontend Design

### Runtime State

- `AppPage` 持有：
  - `selectedModel`
  - `params.mode`
  - `capabilityMap`
- 从这三个状态派生：
  - 当前模型选项
  - 当前模式能力块
  - 当前上传限制

### Parameter Reset Policy

- 切模型：直接重置到目标模型、当前模式的默认参数
- 切模式：直接重置到当前模型、目标模式的默认参数
- 不保留旧参数中的合法值，也不进入“禁用提交等待修正”状态
- 历史任务回填时，若历史模式或参数超出当前能力集，回落到对应模型 / 模式默认值

### Component Responsibilities

- `modelCapabilities.ts`
  - 解析后端 payload
  - 维护本地 fallback
  - 提供“模型 + 模式”默认值和能力查询 helper
- `AppPage.tsx`
  - 加载 capability
  - 切模型 / 切模式时整包重置 params
  - 将当前模式能力透传给上传区、参数抽屉、请求构造
- `ParameterDrawer.tsx`
  - 只渲染当前模式允许的比例、分辨率、时长、数量和 toggle
- `Chatbox.tsx`
  - 只渲染当前模式允许的上传槽位
  - 上传数量校验只读当前模式 `asset_limits`
- `taskRequest.ts`
  - 只发送当前模式支持的字段和素材引用

## Fallback Strategy

- 后端 capability 请求失败时，前端继续使用本地 fallback
- fallback 也采用同样的“模型 + 模式”结构
- fallback 不影响现有登录、任务创建、轮询、历史展示流程

## Testing Strategy

### Backend

- 覆盖 `/api/v1/models/capabilities` 新结构返回
- 断言 `modes.reference` / `modes.frame` 都存在
- 断言模式级字段包含：
  - `default_duration`
  - `supported_durations`
  - `max_count`
  - `asset_limits`

### Frontend

- capability 解析测试：
  - 能正确读取模式级默认值和支持集
  - 请求失败时回退本地 fallback
- 页面行为测试：
  - 切模型时重置到目标模型当前模式默认值
  - 切模式时重置到当前模型目标模式默认值
- 抽屉渲染测试：
  - `reference` 和 `frame` 模式展示不同的参数集合
- 上传区测试：
  - 不同模式显示不同上传槽位和限制
- 请求构造测试：
  - 参考生成只发送参考素材字段
  - 首尾帧只发送首帧 / 尾帧字段

## Risks

- 当前 `GenerationParams` 是单层结构，升级为模式能力后如果 helper 边界不清晰，前端容易重新出现条件分支散落问题
- 历史任务里的旧 metadata 可能没有模式级字段，需要用现有模式推断和默认值兜底
- 如果后续官方再新增第三种生成方式，当前设计仍可扩展，但前端 helper 需要避免把模式写死在过多组件里

## Implementation Notes

- 后端优先保持一个模型一条记录，不拆成“模型 + 模式”两条 route-level 记录
- 前端优先引入新的 mode-scoped helper，而不是在现有 `getModelCapability` 上继续堆条件
- 请求过滤必须继续保持保守策略，避免发送当前模式不支持的字段
