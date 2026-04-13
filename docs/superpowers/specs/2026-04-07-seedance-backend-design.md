# Seedance Gin Backend Design

## Background

Build a Gin-based Go backend in the current `seedance` directory for frontend integration with Volcengine visual models `Doubao-Seedance-2.0-fast` and `Doubao-Seedance-2.0`.

The backend must support:
- reference generation
- first-frame / last-frame generation
- multipart asset upload from frontend
- asset persistence in Volcengine TOS
- task metadata persistence in MySQL `seedance`
- asynchronous task creation and task polling by frontend

## Confirmed Scope

### In scope
- Gin HTTP backend
- MySQL persistence for task metadata only
- Volcengine TOS asset upload flow
- Volcengine Ark video generation create/query integration
- Minimal frontend-facing API set:
  - upload asset
  - create video generation task
  - get task detail
  - list tasks
- Model support:
  - `Doubao-Seedance-2.0-fast`
  - `Doubao-Seedance-2.0`
- Input capability:
  - reference image URLs
  - first frame URL
  - last frame URL

### Out of scope
- frontend pages
- auth / user system
- task cancel / retry
- background worker
- callback-based provider push
- storing image/video binaries in MySQL

## Recommended Architecture

Use a task-orchestration API service.

The backend owns the complete application-facing lifecycle:
1. frontend uploads source assets with multipart
2. backend validates files and uploads them to TOS
3. frontend submits a video generation task using returned TOS URLs
4. backend stores a local task record in MySQL
5. backend calls Volcengine video generation API
6. backend stores provider task ID and current status
7. frontend polls backend task detail endpoint
8. backend lazily refreshes provider status on polling for unfinished tasks
9. backend writes final result URL / failure info to MySQL

This keeps the frontend isolated from provider details and gives a stable contract for later expansion.

## System Components

### HTTP layer
- `POST /api/v1/assets`
  - accepts multipart file upload
  - uploads asset to TOS
  - returns asset metadata and public URL
- `POST /api/v1/video-tasks`
  - validates task request
  - stores task in MySQL
  - calls provider create-task API
  - updates local record with provider task ID and status
- `GET /api/v1/video-tasks/:id`
  - returns task detail
  - refreshes provider status if task is unfinished
- `GET /api/v1/video-tasks`
  - returns paginated task history with optional status filter

### Service layer
- `asset service`
  - input validation
  - temp file management
  - TOS upload
- `video task service`
  - request normalization
  - model selection
  - state transition handling
  - provider request/response mapping
- `provider client`
  - wraps Volcengine Ark create/query APIs
  - isolates provider schema from HTTP handlers

### Persistence layer
- `mysql repository`
  - task create/update/query/list
- `tos storage client`
  - uploads validated asset files
  - returns accessible object URL

## API Design

### 1. Upload asset

`POST /api/v1/assets`

Content type: `multipart/form-data`

Request:
- `file`: uploaded image file
- optional `usage`: `reference`, `first-frame`, `last-frame`

Response:
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "asset_id": "uuid",
    "url": "https://...",
    "filename": "image.png",
    "content_type": "image/png",
    "size": 12345,
    "usage": "reference"
  },
  "request_id": "..."
}
```

### 2. Create video task

`POST /api/v1/video-tasks`

Request body:
```json
{
  "model": "Doubao-Seedance-2.0-fast",
  "prompt": "...",
  "image_urls": ["https://.../ref1.png"],
  "first_frame_url": "https://.../first.png",
  "last_frame_url": "https://.../last.png"
}
```

Notes:
- `model` must be one of the two confirmed model names.
- `image_urls` is used for reference generation.
- `first_frame_url` and `last_frame_url` are optional but supported.
- field set should stay minimal for first release; only provider-supported options should be added.

Response:
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "task_id": "local-task-id",
    "provider_task_id": "provider-task-id",
    "status": "submitted",
    "model": "Doubao-Seedance-2.0-fast",
    "created_at": "2026-04-07T12:00:00+08:00"
  },
  "request_id": "..."
}
```

### 3. Get task detail

`GET /api/v1/video-tasks/:id`

Response:
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "task_id": "local-task-id",
    "provider_task_id": "provider-task-id",
    "status": "processing",
    "model": "Doubao-Seedance-2.0-fast",
    "prompt": "...",
    "image_urls": ["https://.../ref1.png"],
    "first_frame_url": "https://.../first.png",
    "last_frame_url": "https://.../last.png",
    "result_video_url": "https://.../result.mp4",
    "cover_image_url": "https://.../cover.png",
    "error_code": "",
    "error_message": "",
    "created_at": "...",
    "updated_at": "..."
  },
  "request_id": "..."
}
```

Behavior:
- if local status is unfinished, backend queries provider task status before returning
- refreshed status is written back to MySQL

### 4. List tasks

`GET /api/v1/video-tasks?page=1&page_size=20&status=succeeded`

Response contains paginated records for frontend history pages.

## Task State Machine

Use a minimal state machine:
- `pending`: local task created, provider not yet called
- `submitted`: provider task created successfully
- `processing`: provider task still running
- `succeeded`: provider task finished successfully
- `failed`: provider task finished with error

No `cancelled` or `retrying` state in v1.

## Data Model

Use one main task table for v1.

### Table: `video_tasks`
- `id` - local task ID
- `provider_task_id` - provider task ID
- `model` - provider model name
- `status` - local normalized status
- `prompt` - prompt text
- `image_urls_json` - JSON array of reference image URLs
- `first_frame_url` - TOS URL
- `last_frame_url` - TOS URL
- `result_video_url` - final output video URL
- `cover_image_url` - preview image URL if provider returns one
- `error_code` - provider or mapped error code
- `error_message` - human-readable error
- `raw_provider_response_json` - trimmed provider payload for debugging
- `created_at`
- `updated_at`

Rationale:
- no separate asset table in v1
- metadata only in MySQL
- no binary file storage in DB

## TOS Object Key Layout

Use object key prefixes by asset purpose and date.

Examples:
- `seedance/assets/reference/2026/04/07/<uuid>.png`
- `seedance/assets/first-frame/2026/04/07/<uuid>.png`
- `seedance/assets/last-frame/2026/04/07/<uuid>.png`

Rules:
- filename is `uuid + original extension`
- backend returns TOS URL only
- local temp files are deleted after upload

## Error Handling

### HTTP mapping
- invalid request: `400`
- not found: `404`
- provider validation/auth downstream errors: mapped business error, typically `400` or `502`
- TOS upload failure: `500`
- transient provider query failure during polling: return current local state and include refresh error note if needed

### Response envelope
```json
{
  "code": 0,
  "message": "ok",
  "data": {},
  "request_id": "..."
}
```

## Configuration Strategy

Use a single file: `config.yaml`.

The implementation will read all runtime configuration from this file, including:
- server listen address
- MySQL host / port / database / username / password
- Volcengine API key
- TOS bucket / region / endpoint / access key / secret key

Confirmed TOS defaults:
- `bucket`: `rosemary001`
- `region`: `cn-beijing`
- `endpoint`: `tos-cn-beijing.volces.com`
- `s3_endpoint`: `tos-s3-cn-beijing.volces.com`

Operational note:
- this matches the requested delivery format
- if this directory is ever committed to Git, `config.yaml` will expose live secrets
- for production use, migrating to environment-variable override remains recommended

## Project Structure

```text
cmd/server/main.go
config.yaml
internal/config/
internal/router/
internal/http/handler/
internal/service/
internal/provider/volc/
internal/storage/mysql/
internal/storage/tos/
internal/model/
migrations/
```

## Testing Strategy

### Unit tests
- request validation
- state mapping
- repository behavior
- provider response parsing

### Integration checks
- MySQL connectivity
- TOS upload success
- provider create-task success
- provider query-task success

### Runtime strategy
No background worker in v1.
Polling refresh is done in task-detail reads for unfinished tasks.

## Open Implementation Notes

- The exact provider request/response schema must match the current official Volcengine documentation for the create-task and query-task APIs.
- The implementation should prefer official SDK support where practical, but direct HTTP wrappers are acceptable if the SDK surface is incomplete for this API.
- Because the current directory is not a Git repository, the design document cannot be committed here unless the project is initialized as a repo first.
