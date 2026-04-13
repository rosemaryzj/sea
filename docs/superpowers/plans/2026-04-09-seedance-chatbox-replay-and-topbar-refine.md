# Seedance Chatbox Replay And Topbar Refine Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement 12px topbar typography, a left-side parameter drawer, deterministic seed handling with replay provenance, auto-managed attachment mentions, richer result metadata, and history edit/regenerate flows with restored assets.

**Architecture:** Keep the existing React app centered on `AppPage`, but introduce two focused frontend helpers: one for seed/replay metadata and one for reconstructing history tasks into replayable snapshots. Keep backend work minimal and backwards-compatible by extending the existing create-task request with optional `seed_origin` and persisting it into the metadata JSON already stored on each task.

**Tech Stack:** React, TypeScript, PrimeReact, Gin, Go, Vitest, Go test

---

## File Structure

### Frontend files to modify
- `web/src/types/app.ts` — extend composer/task types for replayable history assets and seed provenance.
- `web/src/types/api.ts` — add optional `seed_origin` to the create-task request type.
- `web/src/pages/AppPage.tsx` — orchestrate replay snapshot state, seed generation, edit/regenerate branching, and prompt serialization.
- `web/src/lib/taskRequest.ts` — include `seed_origin` in the request payload.
- `web/src/components/chatbox/Chatbox.tsx` — render prompt with managed mention suffix, keep submit-on-enter behavior, show restored assets.
- `web/src/components/chatbox/ModeUploadSlots.tsx` — tolerate history-restored assets when counting/removing attachments.
- `web/src/components/drawer/ParameterDrawer.tsx` — open from left, add seed helper copy and invalid-state UX.
- `web/src/components/topbar/TopBar.tsx` — keep behavior, tighten all topbar text sizing to 12px.
- `web/src/components/results/ResultMessage.tsx` — show fuller metadata, asset previews/badges, and split `重新编辑` from `重新生成`.
- `web/src/styles/layout.css` — 12px topbar typography, left-drawer positioning, seed helper styling, richer result metadata styling.

### Frontend files to create
- `web/src/lib/seed.ts` — generate, validate, and classify manual vs auto seeds.
- `web/src/lib/replay.ts` — build/parse canonical prompt suffixes, rebuild replayable assets from history payloads, and create replay snapshots.

### Frontend tests to modify/create
- `web/src/lib/taskRequest.test.ts`
- `web/src/pages/AppPage.test.tsx`
- `web/src/App.integration.test.tsx`
- `web/src/components/chatbox/Chatbox.test.tsx`
- `web/src/components/drawer/ParameterDrawer.test.tsx`
- `web/src/components/results/ResultMessage.test.tsx`
- `web/src/components/results/MessageStream.test.tsx`
- `web/src/components/topbar/TopBar.test.tsx`
- Create: `web/src/components/chatbox/ModeUploadSlots.test.tsx`
- Create: `web/src/lib/seed.test.ts`
- Create: `web/src/lib/replay.test.ts`

### Backend files to modify
- `internal/http/handler/video_task_handler.go` — bind optional `seed_origin`.
- `internal/service/video_task_service.go` — persist `seed_origin` into task metadata JSON.
- `internal/provider/volc/client.go` — no behavior change expected, but verify request shape still ignores unknown metadata.

### Backend tests to modify
- `internal/http/handler/video_task_handler_test.go`
- `internal/service/video_task_service_test.go`

---

### Task 1: Add seed provenance support end-to-end

**Files:**
- Create: `web/src/lib/seed.ts`
- Create: `web/src/lib/seed.test.ts`
- Modify: `web/src/types/app.ts`
- Modify: `web/src/types/api.ts`
- Modify: `web/src/lib/taskRequest.ts`
- Modify: `internal/http/handler/video_task_handler.go`
- Modify: `internal/http/handler/video_task_handler_test.go`
- Modify: `internal/service/video_task_service.go`
- Modify: `internal/service/video_task_service_test.go`

- [ ] **Step 1: Write the frontend seed helper tests**

```ts
import { describe, expect, test } from "vitest";
import { classifySeedOrigin, generateAutoSeed, normalizeSeedInput } from "./seed";

describe("seed helpers", () => {
  test("normalizes a valid manual seed", () => {
    expect(normalizeSeedInput(" 28351 ")).toEqual({ value: 28351, error: "" });
  });

  test("rejects invalid seed values", () => {
    expect(normalizeSeedInput("0").error).toContain("1..2147483647");
    expect(normalizeSeedInput("-2").error).toContain("1..2147483647");
    expect(normalizeSeedInput("1.2").error).toContain("整数");
  });

  test("generates auto seeds in the supported range", () => {
    const value = generateAutoSeed(() => 0.5);
    expect(value).toBeGreaterThanOrEqual(1);
    expect(value).toBeLessThanOrEqual(2147483647);
  });

  test("classifies blank seed as auto and explicit seed as manual", () => {
    expect(classifySeedOrigin("")) .toBe("auto");
    expect(classifySeedOrigin("42")).toBe("manual");
  });
});
```

- [ ] **Step 2: Run the frontend seed helper tests to verify they fail**

Run: `cd web && npx vitest run src/lib/seed.test.ts`
Expected: FAIL because `web/src/lib/seed.ts` does not exist yet.

- [ ] **Step 3: Add the shared `SeedOrigin` app type and implement the minimal seed helper module**

Add to `web/src/types/app.ts` first so `web/src/lib/seed.ts` can import it without depending on a later task:

```ts
export type SeedOrigin = "manual" | "auto";
```

```ts
import type { SeedOrigin } from "../types/app";

const MIN_SEED = 1;
const MAX_SEED = 2147483647;

export function normalizeSeedInput(raw: string): { value?: number; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { error: "" };
  if (!/^\d+$/.test(trimmed)) return { error: "请输入 1..2147483647 的整数" };
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < MIN_SEED || value > MAX_SEED) {
    return { error: "请输入 1..2147483647 的整数" };
  }
  return { value, error: "" };
}

export function classifySeedOrigin(raw: string): SeedOrigin {
  return raw.trim() ? "manual" : "auto";
}

export function generateAutoSeed(random = Math.random): number {
  return Math.floor(random() * MAX_SEED) + MIN_SEED;
}
```

- [ ] **Step 4: Extend request typing and task request payload tests**

Add expectations in `web/src/lib/taskRequest.test.ts` that:
- manual seed adds `seed_origin: "manual"`
- blank seed adds a generated `seed` and `seed_origin: "auto"`
- auto seeds are generated only when building the submit/regenerate request payload, not while rendering or restoring history state

Example assertion:

```ts
expect(payload).toMatchObject({
  seed: 42,
  seed_origin: "manual"
});
```

- [ ] **Step 5: Run the targeted frontend tests**

Run: `cd web && npx vitest run src/lib/seed.test.ts src/lib/taskRequest.test.ts`
Expected: PASS.

- [ ] **Step 6: Write the failing backend handler/service tests for `seed_origin`**

Add one handler test and one service test:

```go
if service.lastInput.SeedOrigin != "manual" {
    t.Fatalf("SeedOrigin = %q", service.lastInput.SeedOrigin)
}
```

```go
if !strings.Contains(task.RawProviderResponseJSON, `"seed_origin":"auto"`) {
    t.Fatalf("RawProviderResponseJSON = %s", task.RawProviderResponseJSON)
}
```

Add a metadata-preservation assertion too:

```go
task := &model.VideoTask{RawProviderResponseJSON: `{"ratio":"9:16","count":1}`}
// persist seed + seed_origin
if !strings.Contains(task.RawProviderResponseJSON, `"ratio":"9:16"`) {
    t.Fatalf("RawProviderResponseJSON lost existing metadata: %s", task.RawProviderResponseJSON)
}
```

- [ ] **Step 7: Run the targeted backend tests to verify they fail**

Run: `go test ./internal/http/handler ./internal/service`
Expected: FAIL because `SeedOrigin` is not part of the input flow yet.

- [ ] **Step 8: Implement minimal backend pass-through**

Update the handler request shape and service metadata shape:

```go
type createVideoTaskRequest struct {
    // existing fields...
    Seed       int64  `json:"seed"`
    SeedOrigin string `json:"seed_origin,omitempty"`
}
```

```go
type taskRequestMetadata struct {
    // existing fields...
    Seed       int64  `json:"seed,omitempty"`
    SeedOrigin string `json:"seed_origin,omitempty"`
}
```

When persisting metadata in `internal/service/video_task_service.go`, do not replace the blob wholesale. Implement this exact rule:

```go
var metadata map[string]any
if existing := task.RawProviderResponseJSON; existing != "" {
    _ = json.Unmarshal([]byte(existing), &metadata)
}
if metadata == nil {
    metadata = map[string]any{}
}
metadata["mode"] = inferMode(in)
metadata["resolution"] = in.Resolution
metadata["ratio"] = in.Ratio
metadata["duration"] = in.Duration
metadata["generate_audio"] = in.GenerateAudio
metadata["watermark"] = in.Watermark
metadata["return_last_frame"] = in.ReturnLastFrame
metadata["camera_fixed"] = in.CameraFixed
metadata["seed"] = in.Seed
if in.SeedOrigin == "manual" || in.SeedOrigin == "auto" {
    metadata["seed_origin"] = in.SeedOrigin
} else {
    delete(metadata, "seed_origin")
}
```

Preserve all unrelated keys already in the metadata object; overwrite only the known normalized request keys above.

Backwards-compatibility rules:
- `seed_origin` must stay optional in request binding; do not add `binding:"required"` or equivalent validation that would reject existing clients
- old clients that send only `seed` or neither field must continue to pass through this handler unchanged
- empty or invalid `seed_origin` values must not be persisted; only `"manual"` and `"auto"` are stored

- [ ] **Step 9: Run the targeted backend tests again**

Run: `go test ./internal/http/handler ./internal/service`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add web/src/lib/seed.ts web/src/lib/seed.test.ts web/src/types/app.ts web/src/types/api.ts web/src/lib/taskRequest.ts web/src/lib/taskRequest.test.ts internal/http/handler/video_task_handler.go internal/http/handler/video_task_handler_test.go internal/service/video_task_service.go internal/service/video_task_service_test.go
git commit -m "feat: persist seed provenance metadata"
```

### Task 2: Build replay snapshot + restored asset helpers

**Files:**
- Create: `web/src/lib/replay.ts`
- Create: `web/src/lib/replay.test.ts`
- Modify: `web/src/types/app.ts`
- Modify: `web/src/pages/AppPage.tsx`

- [ ] **Step 1: Write failing tests for replay snapshot reconstruction**

```ts
import { buildReplaySnapshot, buildManagedPrompt } from "./replay";
import type { VideoTaskPayload } from "../types/api";
import type { ComposerAsset } from "../types/app";

const referencePayload: VideoTaskPayload = {
  id: "task-reference",
  provider_task_id: "provider-reference",
  model: "Doubao-Seedance-2.0",
  executed_model: "Doubao-Seedance-2.0",
  mode: "reference",
  status: "succeeded",
  prompt: "赛博朋克女孩在雨夜街头奔跑\n\n@图片1 @图片2 @视频1 @音频1",
  image_urls_json: JSON.stringify(["https://example.com/image-1.png", "https://example.com/image-2.png"]),
  video_urls_json: JSON.stringify(["https://example.com/video-1.mp4"]),
  audio_urls_json: JSON.stringify(["https://example.com/audio-1.mp3"]),
  first_frame_url: "",
  last_frame_url: "",
  result_video_url: "",
  cover_image_url: "",
  error_code: "",
  error_message: "",
  raw_provider_response_json: JSON.stringify({ mode: "reference", seed: 28351, seed_origin: "manual" }),
  fallback_used: false,
  fallback_reason: "",
  persistent_object_key: "",
  persistent_storage_provider: "",
  estimated_tokens: 120,
  actual_tokens: 0,
  display_tokens: 120,
  created_at: "2026-04-09T00:00:00Z",
  updated_at: "2026-04-09T00:00:00Z"
};

const nonCanonicalPayload: VideoTaskPayload = {
  ...referencePayload,
  prompt: "保留这段用户文本 @图片1 旧文本",
  raw_provider_response_json: JSON.stringify({ seed: 42 })
};

const framePayload: VideoTaskPayload = {
  ...referencePayload,
  id: "task-frame",
  provider_task_id: "provider-frame",
  mode: "frame",
  prompt: "镜头从白天过渡到夜晚\n\n@首帧1 @尾帧1",
  image_urls_json: "[]",
  video_urls_json: "[]",
  audio_urls_json: "[]",
  first_frame_url: "https://example.com/first.png",
  last_frame_url: "https://example.com/last.png",
  raw_provider_response_json: JSON.stringify({ mode: "frame", seed: 18, seed_origin: "auto" })
};

const referenceAssets: ComposerAsset[] = [
  { id: "image-1", slot: "image", kind: "image", label: "图片1", source: "history", url: "https://example.com/image-1.png" },
  { id: "video-1", slot: "video", kind: "video", label: "视频1", source: "history", url: "https://example.com/video-1.mp4" }
];

const frameAssets: ComposerAsset[] = [
  { id: "first-1", slot: "first_frame", kind: "image", label: "首帧1", source: "history", url: "https://example.com/first.png" },
  { id: "last-1", slot: "last_frame", kind: "image", label: "尾帧1", source: "history", url: "https://example.com/last.png" }
];

test("rebuilds reference assets in image/video/audio order and strips only the exact managed suffix", () => {
  const snapshot = buildReplaySnapshot(referencePayload);
  expect(snapshot.mode).toBe("reference");
  expect(snapshot.promptBody).toBe("赛博朋克女孩在雨夜街头奔跑");
  expect(snapshot.assets.map((item) => item.label)).toEqual(["图片1", "图片2", "视频1", "音频1"]);
  expect(snapshot.seedOrigin).toBe("manual");
});

test("preserves non-canonical trailing @ text as user prompt body", () => {
  const snapshot = buildReplaySnapshot(nonCanonicalPayload);
  expect(snapshot.promptBody).toContain("@图片1 旧文本");
  expect(snapshot.seedOrigin).toBe("auto");
});

test("rebuilds frame assets in first-frame then last-frame order", () => {
  const snapshot = buildReplaySnapshot(framePayload);
  expect(snapshot.mode).toBe("frame");
  expect(snapshot.assets.map((item) => item.label)).toEqual(["首帧1", "尾帧1"]);
});

test("serializes prompt with trimRight plus double-newline separator", () => {
  expect(buildManagedPrompt("主体描述\n", referenceAssets)).toBe("主体描述\n\n@图片1 @视频1");
});

test("serializes suffix-only prompts when prompt body is blank", () => {
  expect(buildManagedPrompt("   \n", frameAssets)).toBe("@首帧1 @尾帧1");
});
```

- [ ] **Step 2: Run the replay helper tests to verify they fail**

Run: `cd web && npx vitest run src/lib/replay.test.ts`
Expected: FAIL because `web/src/lib/replay.ts` does not exist yet.

- [ ] **Step 3: Implement replay types and helper module**

Add to `web/src/types/app.ts`:

```ts
export type ComposerAsset = {
  id: string;
  kind: AssetKind;
  slot: AssetSlot;
  label: string;
  source?: "local" | "history";
  file?: File;
  url?: string;
  previewUrl?: string;
};
```

In `web/src/lib/replay.ts`, implement:
- canonical mention generation
- exact suffix serialization/parsing
- history payload -> replay snapshot mapping
- auto/manual seed replay policy helper
- mode resolution precedence: `raw_provider_response_json.mode` -> top-level `mode` -> infer `frame` when either frame URL exists, else `reference`

- [ ] **Step 4: Expand replay helper tests to cover mode precedence and full canonical suffix restoration**

Add explicit tests:

```ts
test("prefers metadata mode over top-level mode before inferring from frame urls", () => {
  const payload = { ...framePayload, mode: "reference", raw_provider_response_json: JSON.stringify({ mode: "frame", seed: 18, seed_origin: "auto" }) };
  expect(buildReplaySnapshot(payload).mode).toBe("frame");
});

test("builds the exact canonical reference suffix from the restored asset list", () => {
  const snapshot = buildReplaySnapshot(referencePayload);
  expect(buildManagedPrompt(snapshot.promptBody, snapshot.assets)).toBe(
    "赛博朋克女孩在雨夜街头奔跑\n\n@图片1 @图片2 @视频1 @音频1"
  );
});
```

- [ ] **Step 5: Run the targeted replay tests**

Run: `cd web && npx vitest run src/lib/replay.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add web/src/lib/replay.ts web/src/lib/replay.test.ts web/src/types/app.ts web/src/pages/AppPage.tsx
git commit -m "feat: add replay snapshot reconstruction"
```

### Task 3: Make the chatbox prompt/body + attachment mentions deterministic

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/components/chatbox/ModeUploadSlots.tsx`
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`
- Create: `web/src/components/chatbox/ModeUploadSlots.test.tsx`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing chatbox tests for managed mention behavior**

```ts
test("renders the textarea with canonical mention suffixes derived from uploaded assets", () => {
  renderWithPrime(<Chatbox {...props} prompt="主体描述" uploadedAssets={[imageAsset, videoAsset]} />);
  expect(screen.getByDisplayValue("主体描述\n\n@图片1 @视频1")).toBeInTheDocument();
});

test("counts history-restored assets in the matching slot and removes them through the shared remove handler", async () => {
  renderWithPrime(<ModeUploadSlots {...props} uploadedAssets={[historyImageAsset]} />);
  expect(screen.getByText("图片1")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /删除图片1/i }));
  expect(props.onRemoveAsset).toHaveBeenCalledWith("history-image-1");
});

test("submit is disabled when seed input is invalid", () => {
  renderWithPrime(<Chatbox {...props} disabled={false} prompt="主体描述" seedError="请输入 1..2147483647 的整数" />);
  expect(screen.getByRole("button", { name: /生成视频/i })).toBeDisabled();
});
```

- [ ] **Step 2: Run the chatbox tests to verify they fail**

Run: `cd web && npx vitest run src/components/chatbox/Chatbox.test.tsx src/components/chatbox/ModeUploadSlots.test.tsx`
Expected: FAIL because the component still renders raw prompt text and the slot controls still assume file-only assets.

- [ ] **Step 3: Implement the managed prompt body flow**

Update `AppPage.tsx` to store `promptBody` and derive `prompt` from replay helpers:

```ts
const managedPrompt = useMemo(
  () => buildManagedPrompt(promptBody, uploadedAssets),
  [promptBody, uploadedAssets]
);
```

Chatbox should render `managedPrompt`, while `onPromptChange` sends raw textarea edits back through an extractor that removes only the exact previous suffix.

Update `ModeUploadSlots.tsx` at the same time so slot counts, preview rows, and remove actions treat `source: "history"` assets exactly like local assets for the same `slot`/`kind`, using `url` or `previewUrl` when `file` is absent.

- [ ] **Step 4: Add upload/delete integration tests**

Add assertions in `web/src/App.integration.test.tsx` that:
- uploading `图片1` appends `@图片1`
- deleting that asset removes `@图片1`
- frame-mode uploads append `@首帧1 @尾帧1`

- [ ] **Step 5: Run the targeted chatbox/integration tests**

Run: `cd web && npx vitest run src/components/chatbox/Chatbox.test.tsx src/components/chatbox/ModeUploadSlots.test.tsx src/App.integration.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add web/src/components/chatbox/Chatbox.tsx web/src/components/chatbox/ModeUploadSlots.tsx web/src/components/chatbox/Chatbox.test.tsx web/src/components/chatbox/ModeUploadSlots.test.tsx web/src/pages/AppPage.tsx web/src/App.integration.test.tsx web/src/styles/layout.css
git commit -m "feat: auto-manage attachment mentions in chatbox"
```

### Task 4: Expand result cards and history actions

**Files:**
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.test.tsx`
- Modify: `web/src/components/results/MessageStream.tsx`
- Modify: `web/src/components/results/MessageStream.test.tsx`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/pages/AppPage.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing result card tests for richer metadata and split actions**

```ts
test("renders complete generation metadata including seed and toggles", () => {
  renderWithPrime(<ResultMessage task={supportedTask} onRegenerate={vi.fn()} onEdit={vi.fn()} />);
  expect(screen.getByText(/720p/)).toBeInTheDocument();
  expect(screen.getByText(/9:16/)).toBeInTheDocument();
  expect(screen.getByText(/种子值: 28351/)).toBeInTheDocument();
  expect(screen.getByText(/固定镜头: 否/)).toBeInTheDocument();
  expect(screen.getByText(/水印: 开/)).toBeInTheDocument();
});

test("hides unsupported metadata fields instead of guessing defaults", () => {
  renderWithPrime(<ResultMessage task={unsupportedTask} onRegenerate={vi.fn()} onEdit={vi.fn()} />);
  expect(screen.queryByText(/固定镜头:/)).not.toBeInTheDocument();
  expect(screen.queryByText(/水印:/)).not.toBeInTheDocument();
});

test("renders attachment badges or previews for restored assets", () => {
  renderWithPrime(<ResultMessage task={supportedTaskWithAssets} onRegenerate={vi.fn()} onEdit={vi.fn()} />);
  expect(screen.getByText("图片1")).toBeInTheDocument();
  expect(screen.getByText("视频1")).toBeInTheDocument();
});

test("renders separate 编辑 and 重新生成 actions", () => {
  expect(screen.getByRole("button", { name: "重新编辑" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "重新生成" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the targeted result tests to verify they fail**

Run: `cd web && npx vitest run src/components/results/ResultMessage.test.tsx`
Expected: FAIL because only one regenerate action exists and metadata is still minimal.

- [ ] **Step 3: Implement the split history actions, asset badges, and richer metadata rendering**

Add an `onEdit` prop and render a compact metadata list sourced from `task.parameters` and replay asset summaries, including the restored-asset badge/preview strip required by the spec.

- [ ] **Step 4: Update `AppPage` edit/regenerate wiring**

Use:
- `onEdit(task)` -> restore snapshot into composer state
- `onRegenerate(task)` -> rebuild snapshot and call submit immediately using the replay seed policy
- generate a fresh auto seed only when `onRegenerate(task)` actually submits an auto-origin task; do not rotate seeds during render, restore, or idle state hydration
- update `MessageStream.tsx` to pass `onEdit`, `onRegenerate`, and the richer task metadata/asset props through to each `ResultMessage`
- add/adjust `web/src/components/results/MessageStream.test.tsx` so the stream-level prop threading is covered

- [ ] **Step 5: Run the targeted result/page tests**

Run: `cd web && npx vitest run src/components/results/ResultMessage.test.tsx src/components/results/MessageStream.test.tsx src/pages/AppPage.test.tsx src/App.integration.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add web/src/components/results/ResultMessage.tsx web/src/components/results/ResultMessage.test.tsx web/src/components/results/MessageStream.tsx web/src/components/results/MessageStream.test.tsx web/src/pages/AppPage.tsx web/src/pages/AppPage.test.tsx web/src/styles/layout.css web/src/App.integration.test.tsx
 git commit -m "feat: add replay edit actions and richer result metadata"
```

### Task 5: Finish topbar and drawer UI adjustments

**Files:**
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing UI tests for 12px topbar text and left-side drawer classes**

```ts
test("keeps topbar trigger and dropdown typography on the unified compact classes", () => {
  renderWithPrime(<TopBar {...props} />);
  expect(document.querySelector(".workspace-topbar__model-name-unified")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__filter-value-unified")).toBeTruthy();
});

test("renders the parameter drawer with left-side open state", () => {
  renderWithPrime(<ParameterDrawer open {...props} />);
  expect(document.querySelector(".parameter-drawer.is-open")).toBeTruthy();
});
```

Cover these exact topbar elements in either unit tests or DOM assertions:
- model trigger + model dropdown items
- history model filter trigger + dropdown items
- date filter trigger + dropdown items
- favorite/bookmark chip
- logout label

- [ ] **Step 2: Run the targeted topbar/drawer tests to verify they fail where needed**

Run: `cd web && npx vitest run src/components/topbar/TopBar.test.tsx src/components/drawer/ParameterDrawer.test.tsx`
Expected: FAIL once assertions cover the new seed helper copy and left-side layout classes.

- [ ] **Step 3: Implement the UI refinements**

In CSS:
- unify topbar visible text and dropdown item text at `12px`
- switch drawer positioning from right-anchored to left-anchored
- add inline seed helper/error styling

In drawer JSX:

```tsx
<p className="parameter-section__hint">固定值可复现相同结果，留空则每次随机</p>
{seedError ? <p className="parameter-section__error">{seedError}</p> : null}
```

In state handling:
- keep the raw seed input string while the user is typing
- validate and trim on `blur` and on `submit`
- do not rewrite the field value on each `onChange`
- if `seedError` is non-empty, disable submit from both the chatbox primary action and Enter-to-submit

- [ ] **Step 4: Run the targeted UI tests again**

Run: `cd web && npx vitest run src/components/topbar/TopBar.test.tsx src/components/drawer/ParameterDrawer.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run the full verification suite**

Run:
```bash
go test ./...
cd web && npx vitest run
cd web && npm run build
```
Expected:
- Go tests PASS
- Vitest PASS
- Vite build PASS

- [ ] **Step 6: Commit**

```bash
git add web/src/components/topbar/TopBar.tsx web/src/components/topbar/TopBar.test.tsx web/src/components/drawer/ParameterDrawer.tsx web/src/components/drawer/ParameterDrawer.test.tsx web/src/styles/layout.css
git commit -m "feat: refine topbar typography and left drawer"
```
