import { createDefaultParamsForModelAndMode, normalizeParamsForModelAndMode } from "./modelCapabilities";
import type { ComposerAsset, GenerationMode, GenerationOperation, GenerationParams, ModelValue, ReplaySnapshot, SeedOrigin } from "../types/app";
import type { VideoTaskPayload } from "../types/api";

type ProviderMetadata = Partial<GenerationParams> & {
  mode?: string;
  operation?: unknown;
  base_video_url?: unknown;
  extend_seconds?: unknown;
  seed?: unknown;
  seed_origin?: unknown;
  ratio?: unknown;
  resolution?: unknown;
  duration?: unknown;
  count?: unknown;
  generate_audio?: unknown;
  service_tier?: unknown;
  watermark?: unknown;
  camera_fixed?: unknown;
  return_last_frame?: unknown;
  asset_references?: unknown;
};

type ProviderAssetReference = {
  asset_id?: unknown;
  slot?: unknown;
  kind?: unknown;
  label?: unknown;
  url?: unknown;
  preview_url?: unknown;
  object_key?: unknown;
};

function parseProviderMetadata(payload: VideoTaskPayload): ProviderMetadata | null {
  const rawMetadata = payload.replay_metadata_json || payload.raw_provider_response_json;
  if (!rawMetadata) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawMetadata) as ProviderMetadata;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function parseURLList(rawJSON: string): string[] {
  if (!rawJSON) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawJSON);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
  } catch {
    return [];
  }
}

function createHistoryAsset(slot: ComposerAsset["slot"], kind: ComposerAsset["kind"], label: string, url: string, index: number): ComposerAsset {
  return {
    id: `history-${slot}-${index + 1}-${url}`,
    slot,
    kind,
    label,
    source: "history",
    url,
    previewUrl: url
  };
}

function createDefaultLabel(slot: ComposerAsset["slot"], counters: Record<ComposerAsset["slot"], number>): string {
  counters[slot] += 1;
  if (slot === "first_frame") {
    return `首帧${counters[slot]}`;
  }
  if (slot === "last_frame") {
    return `尾帧${counters[slot]}`;
  }
  if (slot === "video") {
    return `视频${counters[slot]}`;
  }
  if (slot === "audio") {
    return `音频${counters[slot]}`;
  }
  return `图片${counters[slot]}`;
}

function parseAssetSlot(value: unknown): ComposerAsset["slot"] | null {
  if (value === "image" || value === "video" || value === "audio" || value === "first_frame" || value === "last_frame") {
    return value;
  }
  return null;
}

function parseAssetKind(slot: ComposerAsset["slot"], kind: unknown): ComposerAsset["kind"] {
  if (kind === "image" || kind === "video" || kind === "audio") {
    return kind;
  }
  if (slot === "video") {
    return "video";
  }
  if (slot === "audio") {
    return "audio";
  }
  return "image";
}

function parseMetadataAssetReferences(raw: unknown): ComposerAsset[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const counters: Record<ComposerAsset["slot"], number> = {
    image: 0,
    video: 0,
    audio: 0,
    first_frame: 0,
    last_frame: 0
  };

  const assets: ComposerAsset[] = [];
  raw.forEach((item, index) => {
    if (!item || typeof item !== "object") {
      return;
    }
    const value = item as ProviderAssetReference;
    const slot = parseAssetSlot(value.slot);
    if (!slot) {
      return;
    }
    const url = typeof value.url === "string" ? value.url.trim() : "";
    if (!url) {
      return;
    }

    const label = typeof value.label === "string" && value.label.trim().length > 0
      ? value.label.trim()
      : createDefaultLabel(slot, counters);
    if (typeof value.label === "string" && value.label.trim().length > 0) {
      counters[slot] += 1;
    }

    const assetID = typeof value.asset_id === "string" && value.asset_id.trim().length > 0
      ? value.asset_id.trim()
      : `history-${slot}-${index + 1}-${url}`;
    const previewURL = typeof value.preview_url === "string" && value.preview_url.trim().length > 0
      ? value.preview_url.trim()
      : url;
    assets.push({
      id: assetID,
      assetId: assetID,
      slot,
      kind: parseAssetKind(slot, value.kind),
      label,
      source: "history",
      url,
      previewUrl: previewURL,
      objectKey: typeof value.object_key === "string" ? value.object_key.trim() : undefined
    });
  });
  return assets;
}

export function resolveReplayMode(payload: VideoTaskPayload): GenerationMode {
  const metadata = parseProviderMetadata(payload);
  if (metadata?.mode === "reference" || metadata?.mode === "frame") {
    return metadata.mode;
  }
  if (payload.mode === "reference" || payload.mode === "frame") {
    return payload.mode;
  }
  if (payload.first_frame_url || payload.last_frame_url) {
    return "frame";
  }
  return "reference";
}

function parseOperationValue(value: unknown): GenerationOperation {
  if (value === "edit" || value === "extend") {
    return value;
  }
  return "generate";
}

export function resolveReplayOperation(payload: VideoTaskPayload): GenerationOperation {
  const metadata = parseProviderMetadata(payload);
  return parseOperationValue(metadata?.operation ?? payload.operation);
}

export function resolveReplayBaseVideoURL(payload: VideoTaskPayload): string {
  const metadata = parseProviderMetadata(payload);
  const rawValue = metadata?.base_video_url ?? payload.base_video_url;
  if (typeof rawValue !== "string") {
    return "";
  }
  return rawValue.trim();
}

export function resolveReplayExtendSeconds(payload: VideoTaskPayload): number {
  const metadata = parseProviderMetadata(payload);
  const rawValue = metadata?.extend_seconds ?? payload.extend_seconds;
  if (typeof rawValue === "number" && Number.isFinite(rawValue) && rawValue > 0) {
    return Math.floor(rawValue);
  }
  return 0;
}

export function deriveSeedOriginFromMetadata(payload: VideoTaskPayload): SeedOrigin {
  const metadata = parseProviderMetadata(payload);
  if (metadata?.seed_origin === "manual" || metadata?.seed_origin === "auto") {
    return metadata.seed_origin;
  }
  if (metadata && Object.prototype.hasOwnProperty.call(metadata, "seed") && metadata.seed != null) {
    return "auto";
  }
  return "auto";
}

export function rebuildHistoryAssets(payload: VideoTaskPayload): ComposerAsset[] {
  const metadata = parseProviderMetadata(payload);
  const metadataAssets = parseMetadataAssetReferences(metadata?.asset_references);
  if (metadataAssets.length > 0) {
    return metadataAssets;
  }

  if (resolveReplayMode(payload) === "frame") {
    const assets: ComposerAsset[] = [];
    if (payload.first_frame_url) {
      assets.push(createHistoryAsset("first_frame", "image", "首帧1", payload.first_frame_url, assets.length));
    }
    if (payload.last_frame_url) {
      assets.push(createHistoryAsset("last_frame", "image", "尾帧1", payload.last_frame_url, assets.length));
    }
    return assets;
  }

  const images = parseURLList(payload.image_urls_json).map((url, index) =>
    createHistoryAsset("image", "image", `图片${index + 1}`, url, index)
  );
  const videos = parseURLList(payload.video_urls_json).map((url, index) =>
    createHistoryAsset("video", "video", `视频${index + 1}`, url, index)
  );
  const audios = parseURLList(payload.audio_urls_json).map((url, index) =>
    createHistoryAsset("audio", "audio", `音频${index + 1}`, url, index)
  );
  return [...images, ...videos, ...audios];
}

export function buildManagedMentionSuffix(assets: ComposerAsset[]): string {
  const imageCount = assets.filter((asset) => asset.slot === "image").length;
  const videoCount = assets.filter((asset) => asset.slot === "video").length;
  const audioCount = assets.filter((asset) => asset.slot === "audio").length;
  const firstFrameCount = assets.filter((asset) => asset.slot === "first_frame").length;
  const lastFrameCount = assets.filter((asset) => asset.slot === "last_frame").length;

  const mentions: string[] = [];
  for (let index = 1; index <= imageCount; index += 1) {
    mentions.push(`@图片${index}`);
  }
  for (let index = 1; index <= videoCount; index += 1) {
    mentions.push(`@视频${index}`);
  }
  for (let index = 1; index <= audioCount; index += 1) {
    mentions.push(`@音频${index}`);
  }
  for (let index = 1; index <= firstFrameCount; index += 1) {
    mentions.push(`@首帧${index}`);
  }
  for (let index = 1; index <= lastFrameCount; index += 1) {
    mentions.push(`@尾帧${index}`);
  }

  return mentions.join(" ");
}

export function buildManagedPrompt(promptBody: string, managedSuffixOrAssets: string | ComposerAsset[]): string {
  const trimmedBody = promptBody.trimEnd();
  const managedSuffix = Array.isArray(managedSuffixOrAssets)
    ? buildManagedMentionSuffix(managedSuffixOrAssets)
    : managedSuffixOrAssets;
  const trimmedSuffix = managedSuffix.trim();

  if (!trimmedSuffix) {
    return trimmedBody;
  }
  if (!trimmedBody) {
    return trimmedSuffix;
  }
  return `${trimmedBody}\n\n${trimmedSuffix}`;
}

export function parseManagedPrompt(storedPrompt: string, restoredAssets: ComposerAsset[]): {
  promptBody: string;
  managedSuffix: string;
} {
  const canonicalSuffix = buildManagedMentionSuffix(restoredAssets);

  if (!canonicalSuffix) {
    return {
      promptBody: storedPrompt,
      managedSuffix: ""
    };
  }

  if (storedPrompt === canonicalSuffix) {
    return {
      promptBody: "",
      managedSuffix: canonicalSuffix
    };
  }

  const separatorSuffix = `\n\n${canonicalSuffix}`;
  if (storedPrompt.endsWith(separatorSuffix)) {
    return {
      promptBody: storedPrompt.slice(0, -separatorSuffix.length),
      managedSuffix: canonicalSuffix
    };
  }

  return {
    promptBody: storedPrompt,
    managedSuffix: ""
  };
}

export function extractPromptBodyFromManagedPromptEdit(nextPrompt: string, previousPromptBody: string, assets: ComposerAsset[]): string {
  const managedSuffix = buildManagedMentionSuffix(assets).trim();
  if (!managedSuffix) {
    return nextPrompt;
  }

  const separatorSuffix = `\n\n${managedSuffix}`;
  const previousManagedPrompt = buildManagedPrompt(previousPromptBody, managedSuffix);

  if (nextPrompt.endsWith(separatorSuffix)) {
    return nextPrompt.slice(0, -separatorSuffix.length);
  }

  if (nextPrompt === managedSuffix) {
    return "";
  }

  if (nextPrompt.startsWith(previousManagedPrompt)) {
    return `${previousPromptBody}${nextPrompt.slice(previousManagedPrompt.length)}`;
  }

  if (previousManagedPrompt === managedSuffix && nextPrompt.startsWith(managedSuffix)) {
    return nextPrompt.slice(managedSuffix.length);
  }

  return nextPrompt;
}

export function buildReplaySnapshot(payload: VideoTaskPayload): ReplaySnapshot {
  const metadata = parseProviderMetadata(payload);
  const mode = resolveReplayMode(payload);
  const operation = resolveReplayOperation(payload);
  const baseVideoUrl = resolveReplayBaseVideoURL(payload);
  const extendSeconds = resolveReplayExtendSeconds(payload);
  const model = ((payload.executed_model || payload.model || "Doubao-Seedance-2.0") as ModelValue);
  const defaultParams = createDefaultParamsForModelAndMode(model, mode);
  const assets = rebuildHistoryAssets(payload);
  const promptBody = payload.prompt ?? "";
  const seedValue = typeof metadata?.seed === "number"
    ? String(metadata.seed)
    : typeof metadata?.seed === "string"
      ? metadata.seed
      : defaultParams.seed;
  const normalizedParams = normalizeParamsForModelAndMode(
    model,
    mode,
    {
      ...defaultParams,
      mode,
      ratio: typeof metadata?.ratio === "string" ? metadata.ratio : defaultParams.ratio,
      resolution: typeof metadata?.resolution === "string" ? metadata.resolution : defaultParams.resolution,
      duration: typeof metadata?.duration === "number" ? metadata.duration : defaultParams.duration,
      count: typeof metadata?.count === "number" ? metadata.count : defaultParams.count,
      generateAudio:
        typeof metadata?.generateAudio === "boolean"
          ? metadata.generateAudio
          : typeof metadata?.generate_audio === "boolean"
            ? metadata.generate_audio
            : defaultParams.generateAudio,
      serviceTier:
        metadata?.serviceTier === true
          ? true
          : metadata?.service_tier === "high"
            ? true
            : defaultParams.serviceTier,
      watermark:
        typeof metadata?.watermark === "boolean"
          ? metadata.watermark
          : defaultParams.watermark,
      cameraFixed:
        typeof metadata?.cameraFixed === "boolean"
          ? metadata.cameraFixed
          : typeof metadata?.camera_fixed === "boolean"
            ? metadata.camera_fixed
            : defaultParams.cameraFixed,
      returnLastFrame:
        typeof metadata?.returnLastFrame === "boolean"
          ? metadata.returnLastFrame
          : typeof metadata?.return_last_frame === "boolean"
            ? metadata.return_last_frame
            : defaultParams.returnLastFrame,
      seed: seedValue
    }
  );

  return {
    promptBody,
    params: normalizedParams,
    mode,
    assets,
    seedOrigin: deriveSeedOriginFromMetadata(payload),
    operation,
    baseVideoUrl,
    extendSeconds
  };
}
