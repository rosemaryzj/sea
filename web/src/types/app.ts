export type AssetKind = "image" | "video" | "audio";
export type AssetSlot = AssetKind | "first_frame" | "last_frame";
export type GenerationMode = "reference" | "frame";
export type GenerationOperation = "generate" | "edit" | "extend";
export type RatioOption = "adaptive" | "16:9" | "9:16" | "1:1" | "4:3" | "3:4" | "21:9";
export type ResolutionOption = "480p" | "720p";
export type TaskStatus = "creating" | "submitted" | "processing" | "succeeded" | "failed";
export type ModelValue = "Doubao-Seedance-2.0" | "Doubao-Seedance-2.0-fast";
export type SeedOrigin = "manual" | "auto";

export type ComposerAsset = {
  id: string;
  assetId?: string;
  kind: AssetKind;
  slot: AssetSlot;
  file?: File;
  label: string;
  source?: "local" | "uploaded" | "history";
  url?: string;
  previewUrl?: string;
  objectKey?: string;
  locked?: boolean;
};

export type ReplaySnapshot = {
  promptBody: string;
  params: GenerationParams;
  mode: GenerationMode;
  assets: ComposerAsset[];
  seedOrigin: SeedOrigin;
  operation: GenerationOperation;
  baseVideoUrl: string;
  extendSeconds: number;
};

export type GenerationParams = {
  mode: GenerationMode;
  ratio: RatioOption;
  resolution: ResolutionOption;
  duration: 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
  count: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  generateAudio: boolean;
  serviceTier?: boolean;
  watermark?: boolean;
  cameraFixed?: boolean;
  returnLastFrame?: boolean;
  webSearch?: boolean;
  timeout?: number;
  seed: string;
};

export type TaskRefreshHint = {
  phase: string;
  nextPollAfterMs: number;
};

export type TaskItem = {
  id: string;
  batchKey?: string;
  status: TaskStatus;
  prompt: string;
  replayPromptBody?: string;
  replayAssets?: ComposerAsset[];
  replaySeedOrigin?: SeedOrigin;
  operation: GenerationOperation;
  baseVideoUrl: string;
  extendSeconds: number;
  model: string;
  executedModel: string;
  resultVideoUrl: string;
  lastFrameUrl: string;
  fallbackUsed: boolean;
  fallbackReason: string;
  persistentObjectKey: string;
  persistentStorageProvider: string;
  estimatedTokens: number;
  actualTokens: number;
  displayTokens: number;
  polledAt?: string;
  refreshHint?: TaskRefreshHint;
  createdAt: string;
  parameters: GenerationParams;
};
