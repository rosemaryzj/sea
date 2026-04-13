import type { CreateVideoTaskRequest } from "../types/api";
import type { ComposerAsset, GenerationOperation, GenerationParams, ModelValue } from "../types/app";
import {
  FALLBACK_MODEL_CAPABILITIES,
  getModeCapability,
  normalizeParamsForModelAndMode,
  type ModelCapabilityMap
} from "./modelCapabilities";
import { classifySeedOrigin, generateAutoSeed, normalizeSeedInput } from "./seed";
import type { SeedOrigin } from "../types/app";

type UploadedAsset = {
  asset: ComposerAsset;
  url: string;
};

type SeedPolicyOverride = {
  origin: SeedOrigin;
  value?: number;
};

type OperationContext = {
  operation: GenerationOperation;
  baseVideoURL?: string;
  extendSeconds?: number;
};

export function buildTaskRequestPayload(
  selectedModel: ModelValue,
  prompt: string,
  params: GenerationParams,
  assets: UploadedAsset[],
  capabilityMap: ModelCapabilityMap = FALLBACK_MODEL_CAPABILITIES,
  seedPolicyOverride?: SeedPolicyOverride,
  operationContext?: OperationContext
): CreateVideoTaskRequest {
  const capability = getModeCapability(selectedModel, params.mode, capabilityMap);
  const normalizedParams = normalizeParamsForModelAndMode(selectedModel, params.mode, params, capabilityMap);
  const imageURLs = assets.filter(({ asset }) => asset.slot === "image").map(({ url }) => url);
  const videoURLs = assets.filter(({ asset }) => asset.slot === "video").map(({ url }) => url);
  const audioURLs = assets.filter(({ asset }) => asset.slot === "audio").map(({ url }) => url);
  const firstFrameURL = assets.find(({ asset }) => asset.slot === "first_frame")?.url;
  const lastFrameURL = assets.find(({ asset }) => asset.slot === "last_frame")?.url;
  const assetReferences = assets.map(({ asset, url }) => ({
    asset_id: asset.assetId,
    slot: asset.slot,
    kind: asset.kind,
    label: asset.label,
    url,
    preview_url: asset.previewUrl,
    object_key: asset.objectKey
  }));
  const normalizedSeed = normalizeSeedInput(normalizedParams.seed);
  const requestedSeedOrigin = seedPolicyOverride?.origin ?? classifySeedOrigin(normalizedParams.seed);
  const seedFields: Pick<CreateVideoTaskRequest, "seed" | "seed_origin"> | Record<string, never> =
    requestedSeedOrigin === "auto"
      ? { seed: seedPolicyOverride?.value ?? generateAutoSeed(), seed_origin: "auto" }
      : seedPolicyOverride?.value !== undefined
        ? { seed: seedPolicyOverride.value, seed_origin: "manual" }
        : normalizedSeed.value !== undefined
          ? { seed: normalizedSeed.value, seed_origin: "manual" }
        : {};

  const basePayload: CreateVideoTaskRequest = {
    operation: operationContext?.operation ?? "generate",
    base_video_url: operationContext?.baseVideoURL?.trim() || undefined,
    extend_seconds: operationContext?.operation === "extend" ? operationContext.extendSeconds : undefined,
    model: selectedModel,
    prompt,
    resolution: normalizedParams.resolution,
    ratio: normalizedParams.ratio,
    duration: normalizedParams.duration,
    ...seedFields
  };
  if (assetReferences.length > 0) {
    basePayload.asset_references = assetReferences;
  }

  if (capability.supportsGenerateAudio) {
    basePayload.generate_audio = normalizedParams.generateAudio;
  }
  if (capability.supportsServiceTier && normalizedParams.serviceTier) {
    basePayload.service_tier = "high";
  }
  if (capability.supportsCameraFixed) {
    basePayload.camera_fixed = normalizedParams.cameraFixed ?? false;
  }
  if (capability.supportsReturnLastFrame) {
    basePayload.return_last_frame = normalizedParams.returnLastFrame ?? false;
  }
  if (capability.supportsWatermark) {
    basePayload.watermark = normalizedParams.watermark ?? false;
  }
  if (capability.supportsWebSearch) {
    basePayload.web_search = normalizedParams.webSearch ?? false;
  }
  if (capability.supportsExecutionTimeout) {
    basePayload.execution_expires_after = normalizedParams.timeout ?? capability.defaultExecutionTimeout;
  }

  if (normalizedParams.mode === "frame") {
    return {
      ...basePayload,
      first_frame_url: firstFrameURL,
      last_frame_url: lastFrameURL
    };
  }

  return {
    ...basePayload,
    image_urls: imageURLs.length > 0 ? imageURLs : undefined,
    video_urls: videoURLs.length > 0 ? videoURLs : undefined,
    audio_urls: audioURLs.length > 0 ? audioURLs : undefined
  };
}
