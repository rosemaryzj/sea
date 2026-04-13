import type { ModelCapabilityListPayload, ModelCapabilityPayload, ModelModeCapabilityPayload } from "../types/api";
import type { AssetSlot, GenerationMode, GenerationParams, ModelValue, RatioOption, ResolutionOption } from "../types/app";

export type ModelOption = {
  label: string;
  value: ModelValue;
  badge?: string;
  meta?: string;
};

export type ModeCapability = {
  defaultResolution: ResolutionOption;
  supportedResolutions: ResolutionOption[];
  defaultRatio: RatioOption;
  supportedRatios: RatioOption[];
  defaultDuration: GenerationParams["duration"];
  supportedDurations: GenerationParams["duration"][];
  defaultExecutionTimeout: number;
  supportedExecutionTimeouts: number[];
  maxCount: GenerationParams["count"];
  assetLimits: Partial<Record<AssetSlot, number>>;
  supportsGenerateAudio: boolean;
  supportsServiceTier: boolean;
  supportsWatermark: boolean;
  supportsReturnLastFrame: boolean;
  supportsCameraFixed: boolean;
  supportsWebSearch: boolean;
  supportsExecutionTimeout: boolean;
};

export type ModelCapability = ModelOption & {
  modes: Record<GenerationMode, ModeCapability>;
};

export type ModelCapabilityMap = Record<ModelValue, ModelCapability>;

type CapabilityRuntime = {
  options: ModelOption[];
  capabilityMap: ModelCapabilityMap;
};

const MODEL_VALUES: ModelValue[] = ["Doubao-Seedance-2.0", "Doubao-Seedance-2.0-fast"];
const MODE_VALUES: GenerationMode[] = ["reference", "frame"];
const RATIO_VALUES: RatioOption[] = ["adaptive", "16:9", "9:16", "1:1", "4:3", "3:4", "21:9"];
const RESOLUTION_VALUES: ResolutionOption[] = ["480p", "720p"];
const DURATION_VALUES: GenerationParams["duration"][] = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const COUNT_VALUES: GenerationParams["count"][] = [1, 2, 3, 4, 5, 6, 7, 8];

const sharedRatios: RatioOption[] = ["adaptive", "16:9", "4:3", "1:1", "3:4", "9:16", "21:9"];
const SEEDANCE_20_DURATIONS: GenerationParams["duration"][] = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const EXECUTION_TIMEOUT_VALUES = Array.from({ length: 72 }, (_, index) => (index + 1) * 3600);

export const FALLBACK_MODEL_CAPABILITIES: ModelCapabilityMap = {
  "Doubao-Seedance-2.0": {
    label: "Doubao-Seedance-2.0",
    value: "Doubao-Seedance-2.0",
    badge: "推荐",
    meta: "260128",
    modes: {
      reference: {
        defaultResolution: "720p",
        supportedResolutions: ["480p", "720p"],
        defaultRatio: "adaptive",
        supportedRatios: sharedRatios,
        defaultDuration: 5,
        supportedDurations: SEEDANCE_20_DURATIONS,
        defaultExecutionTimeout: 172800,
        supportedExecutionTimeouts: EXECUTION_TIMEOUT_VALUES,
        maxCount: 8,
        assetLimits: { image: 9, video: 3, audio: 3 },
        supportsGenerateAudio: true,
        supportsServiceTier: true,
        supportsWatermark: true,
        supportsReturnLastFrame: true,
        supportsCameraFixed: false,
        supportsWebSearch: true,
        supportsExecutionTimeout: true
      },
      frame: {
        defaultResolution: "720p",
        supportedResolutions: ["480p", "720p"],
        defaultRatio: "adaptive",
        supportedRatios: sharedRatios,
        defaultDuration: 5,
        supportedDurations: SEEDANCE_20_DURATIONS,
        defaultExecutionTimeout: 172800,
        supportedExecutionTimeouts: EXECUTION_TIMEOUT_VALUES,
        maxCount: 8,
        assetLimits: { first_frame: 1, last_frame: 1 },
        supportsGenerateAudio: true,
        supportsServiceTier: true,
        supportsWatermark: true,
        supportsReturnLastFrame: true,
        supportsCameraFixed: false,
        supportsWebSearch: true,
        supportsExecutionTimeout: true
      }
    }
  },
  "Doubao-Seedance-2.0-fast": {
    label: "Doubao-Seedance-2.0-fast",
    value: "Doubao-Seedance-2.0-fast",
    badge: "快速",
    meta: "260128",
    modes: {
      reference: {
        defaultResolution: "720p",
        supportedResolutions: ["480p", "720p"],
        defaultRatio: "adaptive",
        supportedRatios: sharedRatios,
        defaultDuration: 5,
        supportedDurations: SEEDANCE_20_DURATIONS,
        defaultExecutionTimeout: 172800,
        supportedExecutionTimeouts: EXECUTION_TIMEOUT_VALUES,
        maxCount: 8,
        assetLimits: { image: 9, video: 3, audio: 3 },
        supportsGenerateAudio: true,
        supportsServiceTier: true,
        supportsWatermark: true,
        supportsReturnLastFrame: true,
        supportsCameraFixed: false,
        supportsWebSearch: true,
        supportsExecutionTimeout: true
      },
      frame: {
        defaultResolution: "720p",
        supportedResolutions: ["480p", "720p"],
        defaultRatio: "adaptive",
        supportedRatios: sharedRatios,
        defaultDuration: 5,
        supportedDurations: SEEDANCE_20_DURATIONS,
        defaultExecutionTimeout: 172800,
        supportedExecutionTimeouts: EXECUTION_TIMEOUT_VALUES,
        maxCount: 8,
        assetLimits: { first_frame: 1, last_frame: 1 },
        supportsGenerateAudio: true,
        supportsServiceTier: true,
        supportsWatermark: true,
        supportsReturnLastFrame: true,
        supportsCameraFixed: false,
        supportsWebSearch: true,
        supportsExecutionTimeout: true
      }
    }
  }
};

export const MODEL_OPTIONS: ModelOption[] = buildModelOptions(FALLBACK_MODEL_CAPABILITIES);

function isModelValue(value: string): value is ModelValue {
  return MODEL_VALUES.includes(value as ModelValue);
}

function isRatioOption(value: string): value is RatioOption {
  return RATIO_VALUES.includes(value as RatioOption);
}

function isResolutionOption(value: string): value is ResolutionOption {
  return RESOLUTION_VALUES.includes(value as ResolutionOption);
}

function isDurationOption(value: number): value is GenerationParams["duration"] {
  return DURATION_VALUES.includes(value as GenerationParams["duration"]);
}

function coerceCount(value: number): GenerationParams["count"] {
  const next = Math.min(8, Math.max(1, Math.round(value)));
  return next as GenerationParams["count"];
}

function buildModelOptions(capabilityMap: ModelCapabilityMap, order: ModelValue[] = MODEL_VALUES): ModelOption[] {
  return order
    .map((value) => capabilityMap[value])
    .filter(Boolean)
    .map(({ label, value, badge, meta }) => ({ label, value, badge, meta }));
}

function coerceModeCapability(payload: ModelModeCapabilityPayload | undefined, fallback: ModeCapability): ModeCapability {
  if (!payload) {
    return fallback;
  }

  const supportedResolutions = payload.supported_resolutions.filter(isResolutionOption);
  const supportedRatios = payload.supported_ratios.filter(isRatioOption);
  const supportedDurations = payload.supported_durations.filter(isDurationOption);
  const supportedExecutionTimeouts = (payload.supported_execution_timeouts || []).filter((value) => EXECUTION_TIMEOUT_VALUES.includes(value));
  const defaultResolution = isResolutionOption(payload.default_resolution) ? payload.default_resolution : fallback.defaultResolution;
  const defaultRatio = isRatioOption(payload.default_ratio) ? payload.default_ratio : fallback.defaultRatio;
  const defaultDuration = isDurationOption(payload.default_duration) ? payload.default_duration : fallback.defaultDuration;
  const defaultExecutionTimeout = supportedExecutionTimeouts.includes(payload.default_execution_timeout)
    ? payload.default_execution_timeout
    : fallback.defaultExecutionTimeout;

  return {
    defaultResolution: supportedResolutions.includes(defaultResolution) ? defaultResolution : fallback.defaultResolution,
    supportedResolutions: supportedResolutions.length > 0 ? supportedResolutions : fallback.supportedResolutions,
    defaultRatio: supportedRatios.includes(defaultRatio) ? defaultRatio : fallback.defaultRatio,
    supportedRatios: supportedRatios.length > 0 ? supportedRatios : fallback.supportedRatios,
    defaultDuration: supportedDurations.includes(defaultDuration) ? defaultDuration : fallback.defaultDuration,
    supportedDurations: supportedDurations.length > 0 ? supportedDurations : fallback.supportedDurations,
    defaultExecutionTimeout,
    supportedExecutionTimeouts: supportedExecutionTimeouts.length > 0 ? supportedExecutionTimeouts : fallback.supportedExecutionTimeouts,
    maxCount: coerceCount(payload.max_count || fallback.maxCount),
    assetLimits: Object.keys(payload.asset_limits || {}).length > 0 ? payload.asset_limits : fallback.assetLimits,
    supportsGenerateAudio: Boolean(payload.supports_generate_audio),
    supportsServiceTier: fallback.supportsServiceTier,
    supportsWatermark: Boolean(payload.supports_watermark),
    supportsReturnLastFrame: Boolean(payload.supports_return_last_frame),
    supportsCameraFixed: Boolean(payload.supports_camera_fixed),
    supportsWebSearch: Boolean(payload.supports_web_search),
    supportsExecutionTimeout: Boolean(payload.supports_execution_timeout)
  };
}

function coerceModelCapability(payload: ModelCapabilityPayload): ModelCapability | null {
  if (!isModelValue(payload.value)) {
    return null;
  }

  const fallback = FALLBACK_MODEL_CAPABILITIES[payload.value];

  return {
    value: payload.value,
    label: payload.label || fallback.label,
    badge: payload.badge || undefined,
    meta: payload.meta || undefined,
    modes: {
      reference: coerceModeCapability(payload.modes?.reference, fallback.modes.reference),
      frame: coerceModeCapability(payload.modes?.frame, fallback.modes.frame)
    }
  };
}

export function createCapabilityRuntime(payload?: ModelCapabilityListPayload | null): CapabilityRuntime {
  if (!payload || !Array.isArray(payload.models)) {
    return {
      options: MODEL_OPTIONS,
      capabilityMap: FALLBACK_MODEL_CAPABILITIES
    };
  }

  const mergedMap: ModelCapabilityMap = { ...FALLBACK_MODEL_CAPABILITIES };
  const orderedValues: ModelValue[] = [];

  payload.models.forEach((item) => {
    const capability = coerceModelCapability(item);
    if (!capability) {
      return;
    }
    mergedMap[capability.value] = capability;
    orderedValues.push(capability.value);
  });

  if (orderedValues.length === 0) {
    return {
      options: MODEL_OPTIONS,
      capabilityMap: FALLBACK_MODEL_CAPABILITIES
    };
  }

  return {
    options: buildModelOptions(mergedMap, orderedValues),
    capabilityMap: mergedMap
  };
}

export function getModelCapability(model: ModelValue, capabilityMap: ModelCapabilityMap = FALLBACK_MODEL_CAPABILITIES): ModelCapability {
  return capabilityMap[model] ?? FALLBACK_MODEL_CAPABILITIES[model];
}

export function getModeCapability(
  model: ModelValue,
  mode: GenerationMode,
  capabilityMap: ModelCapabilityMap = FALLBACK_MODEL_CAPABILITIES
): ModeCapability {
  return getModelCapability(model, capabilityMap).modes[mode];
}

export function createDefaultParamsForModelAndMode(
  model: ModelValue,
  mode: GenerationMode,
  overrides?: Partial<GenerationParams>,
  capabilityMap: ModelCapabilityMap = FALLBACK_MODEL_CAPABILITIES
): GenerationParams {
  const capability = getModeCapability(model, mode, capabilityMap);

  return normalizeParamsForModelAndMode(
    model,
    mode,
    {
      mode,
      ratio: capability.defaultRatio,
      resolution: capability.defaultResolution,
      duration: capability.defaultDuration,
      count: 1,
      generateAudio: capability.supportsGenerateAudio,
      serviceTier: false,
      watermark: false,
      cameraFixed: false,
      returnLastFrame: false,
      webSearch: false,
      timeout: capability.defaultExecutionTimeout,
      seed: "",
      ...overrides
    },
    capabilityMap
  );
}

export function createDefaultParamsForModel(
  model: ModelValue,
  overrides?: Partial<GenerationParams>,
  capabilityMap: ModelCapabilityMap = FALLBACK_MODEL_CAPABILITIES
): GenerationParams {
  const mode = overrides?.mode ?? "reference";
  return createDefaultParamsForModelAndMode(model, mode, overrides, capabilityMap);
}

export function normalizeParamsForModelAndMode(
  model: ModelValue,
  mode: GenerationMode,
  params: GenerationParams,
  capabilityMap: ModelCapabilityMap = FALLBACK_MODEL_CAPABILITIES
): GenerationParams {
  const capability = getModeCapability(model, mode, capabilityMap);
  const duration = capability.supportedDurations.includes(params.duration) ? params.duration : capability.defaultDuration;
  const count = COUNT_VALUES.includes(params.count) && params.count <= capability.maxCount ? params.count : 1;
  const timeout = capability.supportsExecutionTimeout && capability.supportedExecutionTimeouts.includes(params.timeout ?? capability.defaultExecutionTimeout)
    ? (params.timeout ?? capability.defaultExecutionTimeout)
    : capability.defaultExecutionTimeout;

  return {
    ...params,
    mode,
    ratio: capability.supportedRatios.includes(params.ratio) ? params.ratio : capability.defaultRatio,
    resolution: capability.supportedResolutions.includes(params.resolution) ? params.resolution : capability.defaultResolution,
    duration,
    count,
    generateAudio: capability.supportsGenerateAudio ? params.generateAudio : false,
    serviceTier: capability.supportsServiceTier ? Boolean(params.serviceTier) : false,
    watermark: capability.supportsWatermark ? Boolean(params.watermark) : false,
    cameraFixed: capability.supportsCameraFixed ? Boolean(params.cameraFixed) : false,
    returnLastFrame: capability.supportsReturnLastFrame ? Boolean(params.returnLastFrame) : false,
    webSearch: capability.supportsWebSearch ? Boolean(params.webSearch) : false,
    timeout
  };
}

export function normalizeParamsForModel(
  model: ModelValue,
  params: GenerationParams,
  capabilityMap: ModelCapabilityMap = FALLBACK_MODEL_CAPABILITIES
): GenerationParams {
  return normalizeParamsForModelAndMode(model, params.mode, params, capabilityMap);
}
