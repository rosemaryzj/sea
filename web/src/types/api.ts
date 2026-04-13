export type ApiEnvelope<T> = {
  code: number;
  message: string;
  data: T;
  request_id: string;
};

export type ModelModeCapabilityPayload = {
  default_resolution: string;
  supported_resolutions: string[];
  default_ratio: string;
  supported_ratios: string[];
  default_duration: number;
  supported_durations: number[];
  default_execution_timeout: number;
  supported_execution_timeouts: number[];
  max_count: number;
  asset_limits: Record<string, number>;
  supports_generate_audio: boolean;
  supports_watermark: boolean;
  supports_return_last_frame: boolean;
  supports_camera_fixed: boolean;
  supports_web_search: boolean;
  supports_execution_timeout: boolean;
};

export type ModelCapabilityPayload = {
  value: string;
  label: string;
  badge?: string;
  meta?: string;
  modes: {
    reference: ModelModeCapabilityPayload;
    frame: ModelModeCapabilityPayload;
  };
};

export type ModelCapabilityListPayload = {
  models: ModelCapabilityPayload[];
};

export type LoginPayload = {
  authenticated: boolean;
  expires_in: number;
};

export type SessionPayload = {
  authenticated: boolean;
};

export type UploadAssetUsage = "reference" | "first-frame" | "last-frame";

export type AssetPayload = {
  asset_id: string;
  kind?: string;
  url: string;
  preview_url?: string;
  object_key?: string;
  filename: string;
  content_type: string;
  size: number;
  usage: string;
  created_at?: string;
  updated_at?: string;
};

export type TaskAssetReferencePayload = {
  asset_id?: string;
  slot: string;
  kind: string;
  label: string;
  url?: string;
  preview_url?: string;
  object_key?: string;
};

export type CreateVideoTaskRequest = {
  operation?: "generate" | "edit" | "extend";
  base_video_url?: string;
  extend_seconds?: number;
  model: string;
  prompt: string;
  image_urls?: string[];
  video_urls?: string[];
  audio_urls?: string[];
  asset_references?: TaskAssetReferencePayload[];
  first_frame_url?: string;
  last_frame_url?: string;
  generate_audio?: boolean;
  service_tier?: "high";
  watermark?: boolean;
  return_last_frame?: boolean;
  camera_fixed?: boolean;
  web_search?: boolean;
  resolution?: string;
  ratio?: string;
  duration?: number;
  execution_expires_after?: number;
  seed?: number;
  seed_origin?: "manual" | "auto";
};

export type PreflightPayload = {
  ready: boolean;
};

export type RefreshHintPayload = {
  phase: string;
  next_poll_after_ms: number;
};

export type ListVideoTaskFilters = {
  limit?: number;
  page?: number;
  page_size?: number;
  status?: string;
  model?: string;
  favorite_only?: boolean;
  time_range?: string;
};

export type VideoTaskPayload = {
  id: string;
  provider_task_id: string;
  model: string;
  executed_model: string;
  mode: string;
  status: string;
  prompt: string;
  image_urls_json: string;
  video_urls_json: string;
  audio_urls_json: string;
  first_frame_url: string;
  last_frame_url: string;
  result_video_url: string;
  cover_image_url: string;
  error_code: string;
  error_message: string;
  raw_provider_response_json: string;
  replay_metadata_json?: string;
  fallback_used: boolean;
  fallback_reason: string;
  persistent_object_key: string;
  persistent_storage_provider: string;
  estimated_tokens: number;
  actual_tokens: number;
  display_tokens: number;
  polled_at?: string;
  refresh_hint?: RefreshHintPayload;
  operation?: "generate" | "edit" | "extend";
  base_video_url?: string;
  extend_seconds?: number;
  created_at: string;
  updated_at: string;
};
