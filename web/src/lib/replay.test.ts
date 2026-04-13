import {
  buildReplaySnapshot,
  buildManagedMentionSuffix,
  buildManagedPrompt,
  extractPromptBodyFromManagedPromptEdit,
  rebuildHistoryAssets
} from "./replay";
import type { VideoTaskPayload } from "../types/api";

function makeTask(overrides: Partial<VideoTaskPayload> = {}): VideoTaskPayload {
  return {
    id: "task-1",
    provider_task_id: "provider-1",
    model: "Doubao-Seedance-2.0",
    executed_model: "Doubao-Seedance-2.0",
    mode: "reference",
    status: "succeeded",
    prompt: "",
    image_urls_json: "[]",
    video_urls_json: "[]",
    audio_urls_json: "[]",
    first_frame_url: "",
    last_frame_url: "",
    result_video_url: "",
    cover_image_url: "",
    error_code: "",
    error_message: "",
    raw_provider_response_json: "",
    replay_metadata_json: "",
    fallback_used: false,
    fallback_reason: "",
    persistent_object_key: "",
    persistent_storage_provider: "",
    estimated_tokens: 0,
    actual_tokens: 0,
    display_tokens: 0,
    created_at: "2026-04-08T00:00:00Z",
    updated_at: "2026-04-08T00:00:00Z",
    ...overrides
  };
}

test("rebuildHistoryAssets keeps reference assets ordered as images, videos, then audios", () => {
  const payload = makeTask({
    image_urls_json: JSON.stringify(["https://example.com/image-1.png", "https://example.com/image-2.png"]),
    video_urls_json: JSON.stringify(["https://example.com/video-1.mp4"]),
    audio_urls_json: JSON.stringify(["https://example.com/audio-1.mp3", "https://example.com/audio-2.mp3"])
  });

  const assets = rebuildHistoryAssets(payload);

  expect(assets.map((asset) => asset.slot)).toEqual(["image", "image", "video", "audio", "audio"]);
  expect(assets.map((asset) => asset.label)).toEqual(["图片1", "图片2", "视频1", "音频1", "音频2"]);
});

test("rebuildHistoryAssets keeps frame assets in first-frame then last-frame order", () => {
  const payload = makeTask({
    mode: "frame",
    first_frame_url: "https://example.com/first.png",
    last_frame_url: "https://example.com/last.png"
  });

  const assets = rebuildHistoryAssets(payload);

  expect(assets.map((asset) => asset.slot)).toEqual(["first_frame", "last_frame"]);
  expect(assets.map((asset) => asset.label)).toEqual(["首帧1", "尾帧1"]);
});

test("rebuildHistoryAssets prefers metadata asset_references when available", () => {
  const payload = makeTask({
    replay_metadata_json: JSON.stringify({
      mode: "reference",
      asset_references: [
        {
          asset_id: "asset-image-1",
          slot: "image",
          kind: "image",
          label: "图片1",
          url: "https://example.com/image-1.png",
          preview_url: "https://example.com/image-1-thumb.png",
          object_key: "seedance/assets/reference/image-1.png"
        }
      ]
    }),
    image_urls_json: "[]"
  });

  const assets = rebuildHistoryAssets(payload);

  expect(assets).toHaveLength(1);
  expect(assets[0]?.id).toBe("asset-image-1");
  expect(assets[0]?.previewUrl).toBe("https://example.com/image-1-thumb.png");
  expect(assets[0]?.objectKey).toBe("seedance/assets/reference/image-1.png");
});

test("buildReplaySnapshot prefers replay_metadata_json when backend hides raw metadata", () => {
  const payload = makeTask({
    replay_metadata_json: JSON.stringify({
      mode: "reference",
      seed: 2468,
      seed_origin: "manual"
    }),
    raw_provider_response_json: ""
  });

  expect(buildReplaySnapshot(payload).seedOrigin).toBe("manual");
  expect(buildReplaySnapshot(payload).params.seed).toBe("2468");
});

test("buildReplaySnapshot restores service tier from metadata", () => {
  const payload = makeTask({
    replay_metadata_json: JSON.stringify({
      mode: "reference",
      service_tier: "high"
    })
  });

  expect(buildReplaySnapshot(payload).params.serviceTier).toBe(true);
});

test("rebuildHistoryAssets keeps frame asset IDs sequential for partial frame history", () => {
  const payload = makeTask({
    mode: "frame",
    first_frame_url: "",
    last_frame_url: "https://example.com/last-only.png"
  });

  const assets = rebuildHistoryAssets(payload);

  expect(assets).toHaveLength(1);
  expect(assets[0]?.label).toBe("尾帧1");
  expect(assets[0]?.id).toBe("history-last_frame-1-https://example.com/last-only.png");
});

test("buildReplaySnapshot keeps canonical mention prompt text unchanged", () => {
  const payload = makeTask({
    prompt: "用户正文\n\n@图片1 @图片2",
    image_urls_json: JSON.stringify(["https://example.com/image-1.png", "https://example.com/image-2.png"])
  });

  expect(buildReplaySnapshot(payload).promptBody).toBe("用户正文\n\n@图片1 @图片2");
});

test("buildReplaySnapshot preserves non-canonical trailing mention text", () => {
  const payload = makeTask({
    prompt: "用户正文\n\n@图片1 @图片3",
    image_urls_json: JSON.stringify(["https://example.com/image-1.png", "https://example.com/image-2.png"])
  });

  expect(buildReplaySnapshot(payload).promptBody).toBe("用户正文\n\n@图片1 @图片3");
});

test("buildReplaySnapshot keeps trailing newline when prompt has it", () => {
  const payload = makeTask({
    prompt: "用户正文\n\n@图片1 @图片2\n",
    image_urls_json: JSON.stringify(["https://example.com/image-1.png", "https://example.com/image-2.png"])
  });

  expect(buildReplaySnapshot(payload).promptBody).toBe("用户正文\n\n@图片1 @图片2\n");
});

test("buildManagedPrompt uses trim-right and double-newline separator rules", () => {
  expect(buildManagedPrompt("用户正文   ", "@图片1 @视频1")).toBe("用户正文\n\n@图片1 @视频1");
  const frameAssets = rebuildHistoryAssets(
    makeTask({
      mode: "frame",
      first_frame_url: "https://example.com/first.png",
      last_frame_url: "https://example.com/last.png"
    })
  );
  expect(buildManagedPrompt("   ", frameAssets)).toBe("@首帧1 @尾帧1");
});

test("buildReplaySnapshot prefers metadata mode over top-level mode", () => {
  const payload = makeTask({
    mode: "reference",
    raw_provider_response_json: JSON.stringify({ mode: "frame" })
  });

  expect(buildReplaySnapshot(payload).mode).toBe("frame");
});

test("buildManagedMentionSuffix returns canonical suffix from restored assets", () => {
  const payload = makeTask({
    image_urls_json: JSON.stringify(["https://example.com/image-1.png", "https://example.com/image-2.png"]),
    video_urls_json: JSON.stringify(["https://example.com/video-1.mp4"]),
    audio_urls_json: JSON.stringify(["https://example.com/audio-1.mp3"])
  });

  const suffix = buildManagedMentionSuffix(rebuildHistoryAssets(payload));

  expect(suffix).toBe("@图片1 @图片2 @视频1 @音频1");
});

test("buildReplaySnapshot(referencePayload) returns manual seedOrigin from metadata", () => {
  const payload = makeTask({
    raw_provider_response_json: JSON.stringify({
      mode: "reference",
      ratio: "16:9",
      resolution: "720p",
      duration: 8,
      count: 2,
      generate_audio: true,
      seed: 42,
      seed_origin: "manual"
    })
  });

  const snapshot = buildReplaySnapshot(payload);

  expect(snapshot.seedOrigin).toBe("manual");
  expect(snapshot.params.mode).toBe("reference");
  expect(snapshot.params.seed).toBe("42");
});

test("buildReplaySnapshot treats legacy payload with seed but no seed_origin as auto", () => {
  const payload = makeTask({
    raw_provider_response_json: JSON.stringify({
      seed: 1234
    })
  });

  expect(buildReplaySnapshot(payload).seedOrigin).toBe("auto");
});

test("rebuildHistoryAssets defensively handles malformed and non-array URL lists", () => {
  const payload = makeTask({
    image_urls_json: "{not-json",
    video_urls_json: JSON.stringify({ url: "https://example.com/video-1.mp4" }),
    audio_urls_json: JSON.stringify("https://example.com/audio-1.mp3")
  });

  expect(rebuildHistoryAssets(payload)).toEqual([]);
});

test("rebuildHistoryAssets trims URL values and drops whitespace-only entries", () => {
  const payload = makeTask({
    image_urls_json: JSON.stringify(["  https://example.com/image-1.png  ", "   "]),
    video_urls_json: JSON.stringify(["\nhttps://example.com/video-1.mp4\t"]),
    audio_urls_json: JSON.stringify([" https://example.com/audio-1.mp3 "])
  });

  const assets = rebuildHistoryAssets(payload);

  expect(assets.map((asset) => asset.url)).toEqual([
    "https://example.com/image-1.png",
    "https://example.com/video-1.mp4",
    "https://example.com/audio-1.mp3"
  ]);
});

test("extractPromptBodyFromManagedPromptEdit keeps non-trailing suffix-like text in the middle", () => {
  const assets = rebuildHistoryAssets(
    makeTask({
      image_urls_json: JSON.stringify(["https://example.com/image-1.png"])
    })
  );

  const nextPrompt = "中间包含\n\n@图片1\n后续正文";
  expect(extractPromptBodyFromManagedPromptEdit(nextPrompt, "原正文", assets)).toBe(nextPrompt);
});

test("extractPromptBodyFromManagedPromptEdit returns empty body for suffix-only prompt", () => {
  const assets = rebuildHistoryAssets(
    makeTask({
      image_urls_json: JSON.stringify(["https://example.com/image-1.png"])
    })
  );

  expect(extractPromptBodyFromManagedPromptEdit("@图片1", "原正文", assets)).toBe("");
});
