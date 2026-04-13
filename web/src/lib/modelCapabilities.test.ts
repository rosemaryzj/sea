import {
  FALLBACK_MODEL_CAPABILITIES,
  createCapabilityRuntime,
  createDefaultParamsForModelAndMode,
  getModeCapability,
  normalizeParamsForModelAndMode
} from "./modelCapabilities";

test("exposes conservative official-like capabilities for current seedance models and modes", () => {
  expect(getModeCapability("Doubao-Seedance-2.0", "reference")).toMatchObject({
    supportedResolutions: ["480p", "720p"],
    defaultRatio: "adaptive",
    supportedDurations: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    supportsCameraFixed: false,
    maxCount: 8
  });
  expect(getModeCapability("Doubao-Seedance-2.0", "reference") as any).toMatchObject({
    supportsWebSearch: true,
    supportsExecutionTimeout: true,
    defaultExecutionTimeout: 172800
  });
  expect(getModeCapability("Doubao-Seedance-2.0", "reference").supportedExecutionTimeouts).toHaveLength(72);
  expect(getModeCapability("Doubao-Seedance-2.0", "reference").supportedExecutionTimeouts[0]).toBe(3600);
  expect(getModeCapability("Doubao-Seedance-2.0", "reference").supportedExecutionTimeouts[71]).toBe(259200);
  expect(getModeCapability("Doubao-Seedance-2.0-fast", "reference")).toMatchObject({
    supportedResolutions: ["480p", "720p"],
    defaultRatio: "adaptive",
    supportedRatios: ["adaptive", "16:9", "4:3", "1:1", "3:4", "9:16", "21:9"],
    maxCount: 8
  });
  expect(Object.keys(FALLBACK_MODEL_CAPABILITIES)).toEqual(["Doubao-Seedance-2.0", "Doubao-Seedance-2.0-fast"]);
});

test("normalizes unsupported resolutions when switching to a stricter model mode", () => {
  const normalized = normalizeParamsForModelAndMode("Doubao-Seedance-2.0-fast", "frame", {
    mode: "frame",
    ratio: "21:9",
    resolution: "invalid-resolution",
    duration: 15,
    count: 8,
    generateAudio: true,
    watermark: true,
    cameraFixed: true,
    returnLastFrame: true,
    webSearch: true,
    timeout: 72 * 3600,
    seed: "42"
  } as any);

  expect(normalized.ratio).toBe("21:9");
  expect(normalized.resolution).toBe("720p");
  expect(normalized.duration).toBe(15);
  expect(normalized.count).toBe(8);
  expect(normalized.watermark).toBe(true);
  expect(normalized.cameraFixed).toBe(false);
  expect((normalized as any).webSearch).toBe(true);
  expect((normalized as any).timeout).toBe(259200);
});

test("creates model defaults from the active mode capability", () => {
  expect(createDefaultParamsForModelAndMode("Doubao-Seedance-2.0", "reference")).toMatchObject({
    mode: "reference",
    ratio: "adaptive",
    resolution: "720p",
    count: 1
  });
  expect(createDefaultParamsForModelAndMode("Doubao-Seedance-2.0", "reference") as any).toMatchObject({
    webSearch: false,
    timeout: 172800
  });
  expect(createDefaultParamsForModelAndMode("Doubao-Seedance-2.0-fast", "frame")).toMatchObject({
    mode: "frame",
    ratio: "adaptive",
    resolution: "720p",
    returnLastFrame: false
  });
});

test("preserves continuous supported durations from backend capability payloads", () => {
  const runtime = createCapabilityRuntime({
    models: [
      {
        value: "Doubao-Seedance-2.0",
        label: "Doubao-Seedance-2.0",
        modes: {
          reference: {
            default_resolution: "720p",
            supported_resolutions: ["480p", "720p"],
            default_ratio: "adaptive",
            supported_ratios: ["adaptive", "16:9", "9:16"],
            default_duration: 5,
            supported_durations: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
            default_execution_timeout: 172800,
            supported_execution_timeouts: Array.from({ length: 72 }, (_, index) => (index + 1) * 3600),
            max_count: 8,
            asset_limits: { image: 9, video: 3, audio: 3 },
            supports_generate_audio: true,
            supports_watermark: true,
            supports_return_last_frame: true,
            supports_camera_fixed: false,
            supports_web_search: true,
            supports_execution_timeout: true
          },
          frame: {
            default_resolution: "720p",
            supported_resolutions: ["480p", "720p"],
            default_ratio: "adaptive",
            supported_ratios: ["adaptive", "16:9", "9:16"],
            default_duration: 5,
            supported_durations: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
            default_execution_timeout: 172800,
            supported_execution_timeouts: Array.from({ length: 72 }, (_, index) => (index + 1) * 3600),
            max_count: 8,
            asset_limits: { first_frame: 1, last_frame: 1 },
            supports_generate_audio: true,
            supports_watermark: true,
            supports_return_last_frame: true,
            supports_camera_fixed: false,
            supports_web_search: true,
            supports_execution_timeout: true
          }
        }
      }
    ]
  });

  expect(getModeCapability("Doubao-Seedance-2.0", "reference", runtime.capabilityMap).supportedDurations).toEqual([
    4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15
  ]);
  expect(getModeCapability("Doubao-Seedance-2.0", "reference", runtime.capabilityMap).supportedExecutionTimeouts).toHaveLength(72);
  expect(getModeCapability("Doubao-Seedance-2.0", "reference", runtime.capabilityMap).maxCount).toBe(8);

  expect(
    normalizeParamsForModelAndMode(
      "Doubao-Seedance-2.0",
      "reference",
      {
        mode: "reference",
        ratio: "adaptive",
        resolution: "720p",
        duration: 6,
        count: 1,
        generateAudio: true,
        seed: ""
      } as any,
      runtime.capabilityMap
    ).duration
  ).toBe(6);
});

test("ignores unsupported frontend runtime capability resolutions", () => {
  const runtime = createCapabilityRuntime({
    models: [
      {
        value: "Doubao-Seedance-2.0-fast",
        label: "Doubao-Seedance-2.0-fast",
        modes: {
          reference: {
            default_resolution: "invalid-resolution",
            supported_resolutions: ["720p", "invalid-resolution"],
            default_ratio: "21:9",
            supported_ratios: ["21:9", "16:9"],
            default_duration: 5,
            supported_durations: [4, 5, 8],
            default_execution_timeout: 172800,
            supported_execution_timeouts: Array.from({ length: 72 }, (_, index) => (index + 1) * 3600),
            max_count: 8,
            asset_limits: { image: 9, video: 3, audio: 3 },
            supports_generate_audio: true,
            supports_watermark: false,
            supports_return_last_frame: true,
            supports_camera_fixed: false,
            supports_web_search: true,
            supports_execution_timeout: true
          },
          frame: {
            default_resolution: "invalid-resolution",
            supported_resolutions: ["720p", "invalid-resolution"],
            default_ratio: "16:9",
            supported_ratios: ["16:9"],
            default_duration: 5,
            supported_durations: [4, 5],
            default_execution_timeout: 172800,
            supported_execution_timeouts: Array.from({ length: 72 }, (_, index) => (index + 1) * 3600),
            max_count: 8,
            asset_limits: { first_frame: 1, last_frame: 1 },
            supports_generate_audio: true,
            supports_watermark: false,
            supports_return_last_frame: true,
            supports_camera_fixed: false,
            supports_web_search: true,
            supports_execution_timeout: true
          }
        }
      }
    ]
  });

  expect(getModeCapability("Doubao-Seedance-2.0-fast", "reference", runtime.capabilityMap).supportedResolutions).toEqual(["720p"]);
  expect(getModeCapability("Doubao-Seedance-2.0-fast", "reference", runtime.capabilityMap).defaultResolution).toBe("720p");
});
