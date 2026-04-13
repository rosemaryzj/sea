# Seedance Model Preflight Design

## Goal

Make video-task preflight fail early when the current API key has not opened the selected Seedance model, and surface a stable product-safe error instead of letting create fail later with a generic message.

## Problem

The current backend `Preflight` path only validates session-level provider reachability. It does not validate whether the selected model is actually opened for the current API key. As a result, the UI can see `ready=true` and still fail on `POST /video-tasks` with a generic create error.

## Constraints

- Keep API key isolated to the current session context.
- Do not leak raw provider/SDK errors to the frontend.
- Preserve existing generic fallback behavior for non-classified provider failures.
- Reuse current service/provider boundaries instead of adding a parallel validation stack.

## Recommended Approach

### Backend

1. Extend provider-facing preflight capability from session-only validation to model-aware validation.
2. Reuse the existing Ark SDK client but issue a provider-level model capability probe for the selected model.
3. Detect provider errors such as `ModelNotOpen` and `InvalidEndpointOrModel.NotFound` and map them to a stable business error.
4. Keep create-time error classification aligned with preflight so the same model-opening problem yields the same user-facing message in both code paths.

### Frontend

No workflow change is required. The frontend should continue calling preflight before create and display the message returned by the backend. The main improvement comes from the backend returning a precise business message.

## Error Handling

### Classified errors

- Model not opened / endpoint-model not found:
  - User-facing message: `当前 API Key 未开通所选模型，请先在火山方舟控制台开通后再试。`
- Other provider failures during preflight:
  - User-facing message: `当前账号暂时无法使用视频生成功能，请检查模型权限或稍后重试。`
- Other provider failures during create:
  - User-facing message: `暂时无法生成，请检查模型权限、输入素材或稍后重试。`

## Data Flow

1. Frontend submits preflight payload with selected model/mode.
2. Handler binds payload into `service.CreateVideoTaskInput`.
3. Service validates request structure, then asks provider to validate the specific model for the current session.
4. Provider returns success or a classified error.
5. Handler returns a product-safe message.
6. If create is still attempted, create uses the same error classifier.

## Files Impacted

- `internal/provider/volc/client.go`
- `internal/service/video_task_service.go`
- `internal/service/video_task_service_test.go`
- `internal/provider/volc/client_test.go` or service-only tests if provider behavior is best covered through service seams

## Testing Strategy

- Add a failing service test proving preflight returns a model-specific business error when provider returns `ModelNotOpen`.
- Add a failing service test proving create returns the same business error classification for the same provider failure.
- Keep one regression test for generic preflight fallback and one for generic create fallback.
