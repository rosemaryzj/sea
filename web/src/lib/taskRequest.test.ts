import { vi } from "vitest";

import { buildTaskRequestPayload } from "./taskRequest";

test("filters unsupported fields out of the provider payload for doubao-seedance-2.0", () => {
  const referencePayload = buildTaskRequestPayload(
    "Doubao-Seedance-2.0",
    "一只猫在雨夜街头行走",
    {
      mode: "reference",
      ratio: "adaptive",
      resolution: "720p",
      duration: 5,
      count: 1,
      generateAudio: true,
      serviceTier: true,
      watermark: true,
      cameraFixed: true,
      returnLastFrame: true,
      webSearch: true,
      timeout: 172800,
      seed: "42"
    } as any,
    []
  );

  expect(referencePayload).toMatchObject({
    model: "Doubao-Seedance-2.0",
    prompt: "一只猫在雨夜街头行走",
    ratio: "adaptive",
    resolution: "720p",
    duration: 5,
    generate_audio: true,
    service_tier: "high",
    watermark: true,
    return_last_frame: true,
    seed: 42,
    seed_origin: "manual"
  });
  expect(referencePayload).not.toHaveProperty("camera_fixed");
  expect(referencePayload).not.toHaveProperty("asset_references");
  expect((referencePayload as any).web_search).toBe(true);
  expect((referencePayload as any).execution_expires_after).toBe(172800);
});

test("filters reference assets and unsupported toggles out of frame mode requests", () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const payload = buildTaskRequestPayload(
    "Doubao-Seedance-2.0-fast",
    "首尾帧过渡",
    {
      mode: "frame",
      ratio: "21:9",
      resolution: "invalid-resolution",
      duration: 15,
      count: 4,
      generateAudio: true,
      serviceTier: true,
      watermark: true,
      cameraFixed: true,
      returnLastFrame: true,
      webSearch: true,
      timeout: 259200,
      seed: ""
    } as any,
    [
      {
        asset: {
          id: "image-1",
          slot: "image",
          kind: "image",
          file: new File(["img"], "a.png", { type: "image/png" }),
          label: "图片1"
        },
        url: "https://example.com/image.png"
      },
      {
        asset: {
          id: "first-1",
          slot: "first_frame",
          kind: "image",
          file: new File(["img"], "first.png", { type: "image/png" }),
          label: "首帧"
        },
        url: "https://example.com/first.png"
      },
      {
        asset: {
          id: "last-1",
          slot: "last_frame",
          kind: "image",
          file: new File(["img"], "last.png", { type: "image/png" }),
          label: "尾帧"
        },
        url: "https://example.com/last.png"
      }
    ]
  );

  expect(payload).toMatchObject({
    model: "Doubao-Seedance-2.0-fast",
    prompt: "首尾帧过渡",
    ratio: "21:9",
    resolution: "720p",
    duration: 15,
    generate_audio: true,
    service_tier: "high",
    watermark: true,
    return_last_frame: true,
    seed: 1,
    seed_origin: "auto",
    first_frame_url: "https://example.com/first.png",
    last_frame_url: "https://example.com/last.png"
  });
  expect(payload).not.toHaveProperty("image_urls");
  expect(payload).not.toHaveProperty("camera_fixed");
  expect(payload.asset_references?.map((item) => item.slot)).toEqual(["image", "first_frame", "last_frame"]);
  expect((payload as any).web_search).toBe(true);
  expect((payload as any).execution_expires_after).toBe(259200);
  vi.restoreAllMocks();
});

test("omits seed fields when manual seed input is invalid", () => {
  const randomSpy = vi.spyOn(Math, "random").mockReturnValue(0.25);
  const payload = buildTaskRequestPayload(
    "Doubao-Seedance-2.0",
    "invalid seed input",
    {
      mode: "reference",
      ratio: "adaptive",
      resolution: "720p",
      duration: 5,
      count: 1,
      generateAudio: true,
      serviceTier: false,
      watermark: false,
      cameraFixed: false,
      returnLastFrame: false,
      webSearch: false,
      timeout: 172800,
      seed: "12.3"
    } as any,
    []
  );

  expect(payload).not.toHaveProperty("seed");
  expect(payload).not.toHaveProperty("seed_origin");
  expect(payload).not.toHaveProperty("service_tier");
  expect((payload as any).execution_expires_after).toBe(172800);
  expect(randomSpy).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});
