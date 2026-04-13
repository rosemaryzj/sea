import type { GenerationParams } from "../types/app";
import type { ModelValue } from "../types/app";

const FRAMES_PER_SECOND = 24;

const resolutionHeight: Record<GenerationParams["resolution"], number> = {
  "480p": 480,
  "720p": 720
};

function resolveVideoDimensions(
  resolution: GenerationParams["resolution"],
  ratio: GenerationParams["ratio"]
): { width: number; height: number } {
  const base = resolutionHeight[resolution];

  switch (ratio) {
    case "4:3":
      return { width: Math.round((base * 4) / 3), height: base };
    case "1:1":
      return { width: base, height: base };
    case "3:4":
      return { width: base, height: Math.round((base * 4) / 3) };
    case "9:16":
      return { width: base, height: Math.round((base * 16) / 9) };
    case "21:9":
      return { width: Math.round((base * 21) / 9), height: base };
    case "adaptive":
    case "16:9":
    default:
      return { width: Math.round((base * 16) / 9), height: base };
  }
}

const modelPricePerThousand: Record<ModelValue, number> = {
  "Doubao-Seedance-2.0": 0.046,
  "Doubao-Seedance-2.0-fast": 0.037
};

export function calculateTokenEstimate(params: GenerationParams) {
  const { width, height } = resolveVideoDimensions(params.resolution, params.ratio);
  const tokensPerVideo = Math.round((width * height * FRAMES_PER_SECOND * params.duration) / 1024);
  return tokensPerVideo * params.count;
}

export function getModelPricePerThousand(model: ModelValue) {
  return modelPricePerThousand[model];
}

export function calculatePriceEstimate(model: ModelValue, tokens: number) {
  return (tokens / 1000) * getModelPricePerThousand(model);
}

export function formatPriceEstimate(model: ModelValue, tokens: number) {
  return `¥${calculatePriceEstimate(model, tokens).toFixed(4)}`;
}
