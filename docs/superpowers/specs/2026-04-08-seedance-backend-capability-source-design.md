# Seedance Backend Capability Source Design

## Goal

把当前前端维护的 Seedance 模型能力表下沉到后端，提供统一的只读接口给前端消费，避免前后端各自维护模型能力配置。

## Scope

### Included

- 后端新增 `GET /api/v1/models/capabilities`
- 后端集中维护模型列表、默认参数和支持能力
- 前端启动时拉取能力表
- 前端在接口失败时回退到本地静态 capability
- 前端模型下拉、参数抽屉、默认参数和请求过滤统一切到服务端能力源

### Excluded

- 不做按账号实时开通检测
- 不做从火山官方文档自动同步能力
- 不做数据库持久化
- 不做新的鉴权流程

## Design

### 1. Backend Capability Source

- 后端新增一层轻量 capability provider
- 这层只负责返回当前项目认定的模型能力配置
- 不依赖数据库，不依赖第三方探测，不引入额外运行时不确定性

### 2. API Contract

- 路径：`GET /api/v1/models/capabilities`
- 返回结构：
  - `models`
    - `value`
    - `label`
    - `badge`
    - `meta`
    - `default_resolution`
    - `supported_resolutions`
    - `default_ratio`
    - `supported_ratios`
    - `supports_generate_audio`
    - `supports_watermark`
    - `supports_return_last_frame`
    - `supports_camera_fixed`

### 3. Frontend Integration

- `AppPage` 在 session 建立后请求 capability
- 成功时：
  - 顶部模型列表使用服务端返回
  - 参数默认值使用服务端返回
  - 切换模型与构造请求都按服务端能力执行
- 失败时：
  - 使用当前本地 fallback capability
  - 保持页面可用，不阻断生成

### 4. Responsibility Split

- 后端：唯一真相源
- 前端：展示与兜底 fallback
- fallback 只在接口失败时使用，不再是默认主路径

## Testing

- 后端新增 capability handler / router 测试
- 前端新增 capability fetch 成功与失败回退测试
- 保持现有参数纠偏和请求过滤测试继续通过
