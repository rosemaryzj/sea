import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, test, vi } from "vitest";
import App from "./App";
import { renderWithPrime } from "./test/setup";

function mockResponse(data: unknown) {
  return {
    ok: true,
    json: async () => ({ code: 0, message: "ok", data, request_id: "r" })
  };
}

function getComposer(name: RegExp) {
  return screen.getByRole("textbox", { name });
}

function findComposer(name: RegExp) {
  return screen.findByRole("textbox", { name });
}

function composerText(element: HTMLElement) {
  return element.textContent ?? "";
}

function buildCapabilityPayload(models?: Array<Record<string, unknown>>) {
  const timeoutValues = Array.from({ length: 72 }, (_, index) => (index + 1) * 3600);

  return {
    models: models ?? [
      {
        value: "Doubao-Seedance-2.0",
        label: "Doubao-Seedance-2.0",
        badge: "推荐",
        meta: "260128",
        modes: {
          reference: {
            default_resolution: "720p",
            supported_resolutions: ["480p", "720p"],
            default_ratio: "adaptive",
            supported_ratios: ["adaptive", "16:9", "4:3", "1:1", "3:4", "9:16", "21:9"],
            default_duration: 5,
            supported_durations: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
            max_count: 8,
            asset_limits: { image: 9, video: 3, audio: 3 },
            supports_generate_audio: true,
            supports_watermark: true,
            supports_return_last_frame: true,
            supports_camera_fixed: false,
            supports_web_search: true,
            supports_execution_timeout: true,
            default_execution_timeout: 172800,
            supported_execution_timeouts: timeoutValues
          },
          frame: {
            default_resolution: "720p",
            supported_resolutions: ["480p", "720p"],
            default_ratio: "adaptive",
            supported_ratios: ["adaptive", "16:9", "4:3", "1:1", "3:4", "9:16", "21:9"],
            default_duration: 5,
            supported_durations: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
            max_count: 8,
            asset_limits: { first_frame: 1, last_frame: 1 },
            supports_generate_audio: true,
            supports_watermark: true,
            supports_return_last_frame: true,
            supports_camera_fixed: false,
            supports_web_search: true,
            supports_execution_timeout: true,
            default_execution_timeout: 172800,
            supported_execution_timeouts: timeoutValues
          }
        }
      },
      {
        value: "Doubao-Seedance-2.0-fast",
        label: "Doubao-Seedance-2.0-fast",
        badge: "快速",
        meta: "260128",
        modes: {
          reference: {
            default_resolution: "720p",
            supported_resolutions: ["480p", "720p"],
            default_ratio: "adaptive",
            supported_ratios: ["adaptive", "16:9", "4:3", "1:1", "3:4", "9:16", "21:9"],
            default_duration: 5,
            supported_durations: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
            max_count: 8,
            asset_limits: { image: 9, video: 3, audio: 3 },
            supports_generate_audio: true,
            supports_watermark: true,
            supports_return_last_frame: true,
            supports_camera_fixed: false,
            supports_web_search: true,
            supports_execution_timeout: true,
            default_execution_timeout: 172800,
            supported_execution_timeouts: timeoutValues
          },
          frame: {
            default_resolution: "720p",
            supported_resolutions: ["480p", "720p"],
            default_ratio: "adaptive",
            supported_ratios: ["adaptive", "16:9", "4:3", "1:1", "3:4", "9:16", "21:9"],
            default_duration: 5,
            supported_durations: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
            max_count: 8,
            asset_limits: { first_frame: 1, last_frame: 1 },
            supports_generate_audio: true,
            supports_watermark: true,
            supports_return_last_frame: true,
            supports_camera_fixed: false,
            supports_web_search: true,
            supports_execution_timeout: true,
            default_execution_timeout: 172800,
            supported_execution_timeouts: timeoutValues
          }
        }
      },
    ]
  };
}

function createFetchMock(options?: {
  capabilities?: ReturnType<typeof buildCapabilityPayload>;
  tasks?: unknown;
  createResponses?: unknown[];
  uploadResponses?: unknown[];
  persistResponse?: unknown;
  deleteResponse?: unknown;
}) {
  const createResponses = [...(options?.createResponses ?? [])];
  const uploadResponses = [...(options?.uploadResponses ?? [])];

  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    const method = String(init?.method ?? "GET").toUpperCase();

    if (path.endsWith("/auth/session") && method === "GET") {
      return Promise.resolve(mockResponse({ authenticated: true }));
    }
    if (path.endsWith("/models/capabilities") && method === "GET") {
      return Promise.resolve(mockResponse(options?.capabilities ?? buildCapabilityPayload()));
    }
    if (path.includes("/video-tasks?") && method === "GET") {
      return Promise.resolve(mockResponse(options?.tasks ?? []));
    }
    if (path.endsWith("/assets") && method === "POST") {
      return Promise.resolve(mockResponse(uploadResponses.shift() ?? {}));
    }
    if (path.endsWith("/video-tasks/preflight") && method === "POST") {
      return Promise.resolve(mockResponse({ ready: true }));
    }
    if (path.endsWith("/video-tasks") && method === "POST") {
      return Promise.resolve(mockResponse(createResponses.shift() ?? {}));
    }
    if (path.endsWith("/video-tasks/edit") && method === "POST") {
      return Promise.resolve(mockResponse(createResponses.shift() ?? {}));
    }
    if (path.endsWith("/video-tasks/extend") && method === "POST") {
      return Promise.resolve(mockResponse(createResponses.shift() ?? {}));
    }
    if (path.endsWith("/persist") && method === "POST") {
      return Promise.resolve(mockResponse(options?.persistResponse ?? {}));
    }
    if (path.includes("/video-tasks/") && method === "DELETE") {
      return Promise.resolve(mockResponse(options?.deleteResponse ?? { deleted: true }));
    }
    if (path.includes("/video-tasks/") && method === "GET") {
      return Promise.resolve(mockResponse({}));
    }

    return Promise.reject(new Error(`unexpected fetch: ${method} ${path}`));
  });

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function findCall(fetchMock: ReturnType<typeof vi.fn>, matcher: (path: string, method: string) => boolean) {
  return fetchMock.mock.calls.find(([input, init]) => matcher(String(input), String(init?.method ?? "GET").toUpperCase()));
}

afterEach(() => {
  vi.restoreAllMocks();
});

beforeEach(() => {
  window.history.replaceState({}, "", "/app");
});

test("restores the latest task history into the message stream on /app", async () => {
  const fetchMock = createFetchMock({
    tasks: [
      {
        id: "task-restore",
        provider_task_id: "provider-restore",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0-fast",
        mode: "reference",
        status: "succeeded",
        prompt: "恢复的历史提示词",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/restore.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: true,
        fallback_reason: "fallback",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 98,
        display_tokens: 98,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ]
  });

  renderWithPrime(<App />);

  expect(await screen.findByText("对话记录")).toBeInTheDocument();
  expect(screen.getByText("共 1 条结果")).toBeInTheDocument();
  expect(await screen.findByText("恢复的历史提示词")).toBeInTheDocument();
  expect(screen.queryByText("实际 98 Tokens")).not.toBeInTheDocument();
  expect(screen.getByText("实际消耗")).toBeInTheDocument();
  expect(screen.getByText("98 Tokens")).toBeInTheDocument();
  expect(document.querySelector(".prompt-message")).toBeTruthy();
  expect(document.querySelector(".result-message")).toBeTruthy();

  const listRequest = findCall(fetchMock, (path, method) => path.includes("/video-tasks?") && method === "GET");
  expect(String(listRequest?.[0])).toContain("time_range=1d");
});

test("appends a new prompt and result pair after submitting from the bottom chatbox", async () => {
  const user = userEvent.setup();
  const fetchMock = createFetchMock({
    createResponses: [
      {
        id: "task-new",
        provider_task_id: "provider-new",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "submitted",
        prompt: "一只猫在雨夜街头行走",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 0,
        display_tokens: 120,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ]
  });

  renderWithPrime(<App />);

  const composer = await findComposer(/使用@可快速引用上传的文件/i);
  await user.type(composer, "一只猫在雨夜街头行走");
  await user.click(screen.getByRole("button", { name: "生成" }));

  await waitFor(() => {
    expect(screen.getByText("一只猫在雨夜街头行走")).toBeInTheDocument();
    expect(document.querySelector(".result-message")).toBeTruthy();
  });
  expect(screen.queryByText("运镜固定 开")).not.toBeInTheDocument();
  expect(screen.queryByText("运镜固定 关")).not.toBeInTheDocument();
  expect(screen.queryByText("水印 开")).not.toBeInTheDocument();
  expect(screen.getByText("水印 关")).toBeInTheDocument();

  const createRequest = findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST");
  const requestBody = JSON.parse(String(createRequest?.[1]?.body));
  expect(requestBody).toMatchObject({
    model: "Doubao-Seedance-2.0",
    prompt: "一只猫在雨夜街头行走",
    ratio: "adaptive",
    resolution: "720p",
    duration: 5,
    generate_audio: true,
    watermark: false,
    return_last_frame: false
  });
  expect(requestBody).not.toHaveProperty("camera_fixed");
});

test("surfaces a sanitized side notice when preflight blocks generation", async () => {
  const user = userEvent.setup();
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      const method = String(init?.method ?? "GET").toUpperCase();

      if (path.endsWith("/auth/session") && method === "GET") {
        return Promise.resolve(mockResponse({ authenticated: true }));
      }
      if (path.endsWith("/models/capabilities") && method === "GET") {
        return Promise.resolve(mockResponse(buildCapabilityPayload()));
      }
      if (path.includes("/video-tasks?") && method === "GET") {
        return Promise.resolve(mockResponse([]));
      }
      if (path.endsWith("/video-tasks/preflight") && method === "POST") {
        return Promise.resolve({
          ok: false,
          json: async () => ({
            code: 400,
            message: "当前账号暂时无法使用视频生成功能，请检查模型权限或稍后重试。",
            data: null,
            request_id: "r"
          })
        });
      }

      return Promise.reject(new Error(`unexpected fetch: ${method} ${path}`));
    })
  );

  renderWithPrime(<App />);

  const composer = await findComposer(/使用@可快速引用上传的文件/i);
  await user.type(composer, "参考生成失败提示");
  await user.click(screen.getByRole("button", { name: "生成" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("当前账号暂时无法使用视频生成功能，请检查模型权限或稍后重试。");
  expect(screen.queryByText("当前账号未开通 Doubao-Seedance-2.0，请先在火山方舟控制台开通后重试")).not.toBeInTheDocument();
});

test("submits first and last frame urls separately in frame mode", async () => {
  const user = userEvent.setup();
  const fetchMock = createFetchMock({
    uploadResponses: [
      {
        asset_id: "asset-first",
        url: "https://example.com/first.png",
        filename: "first.png",
        content_type: "image/png",
        size: 100,
        usage: "image"
      },
      {
        asset_id: "asset-last",
        url: "https://example.com/last.png",
        filename: "last.png",
        content_type: "image/png",
        size: 100,
        usage: "image"
      }
    ],
    createResponses: [
      {
        id: "task-frame",
        provider_task_id: "provider-frame",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "frame",
        status: "submitted",
        prompt: "首尾帧测试",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "https://example.com/first.png",
        last_frame_url: "https://example.com/last.png",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 0,
        display_tokens: 120,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ]
  });

  const { container } = renderWithPrime(<App />);

  await user.click(await screen.findByRole("button", { name: "首尾帧" }));

  const uploadInputs = container.querySelectorAll('.chatbox-upload input[type="file"]');
  await user.upload(uploadInputs[0] as HTMLInputElement, new File(["first"], "first.png", { type: "image/png" }));
  await user.upload(uploadInputs[1] as HTMLInputElement, new File(["last"], "last.png", { type: "image/png" }));

  const composer = getComposer(/输入你想要生成的内容画面/i);
  await user.type(composer, "首尾帧测试");
  await user.click(screen.getByRole("button", { name: "生成" }));

  await waitFor(() => {
    expect(findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST")).toBeTruthy();
  });

  const createRequest = findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST");
  const requestBody = JSON.parse(String(createRequest?.[1]?.body));
  expect(requestBody.first_frame_url).toBe("https://example.com/first.png");
  expect(requestBody.last_frame_url).toBe("https://example.com/last.png");
});

test("uploading and deleting a reference image updates explicit mentions in the composer", async () => {
  const user = userEvent.setup();
  createFetchMock();

  const { container } = renderWithPrime(<App />);

  await waitFor(() => {
    expect(container.querySelector('.chatbox-upload--reference input[type="file"]')).not.toBeNull();
  });

  const input = container.querySelector('.chatbox-upload--reference input[type="file"]') as HTMLInputElement | null;
  if (!input) {
    throw new Error("reference upload input not found");
  }

  await user.upload(input, new File(["img"], "demo.png", { type: "image/png" }));

  const composer = getComposer(/使用@可快速引用上传的文件/i);
  expect(composerText(composer)).toContain("@图片1");
  expect(screen.getByText("图片1")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "删除图片1" }));
  await waitFor(() => {
    expect(composerText(composer)).not.toContain("@图片1");
  });
  expect(screen.queryByText("图片1")).not.toBeInTheDocument();
});

test("deleting one of multiple same-slot assets re-canonicalizes remaining labels and mentions", async () => {
  const user = userEvent.setup();
  createFetchMock();
  const { container } = renderWithPrime(<App />);

  await waitFor(() => {
    expect(container.querySelector('.chatbox-upload--reference input[type="file"]')).not.toBeNull();
  });

  const input = container.querySelector('.chatbox-upload--reference input[type="file"]') as HTMLInputElement;
  await user.upload(input, [
    new File(["img-1"], "one.png", { type: "image/png" }),
    new File(["img-2"], "two.png", { type: "image/png" })
  ]);

  const composer = getComposer(/使用@可快速引用上传的文件/i);
  expect(composerText(composer)).toContain("@图片1");
  expect(composerText(composer)).toContain("@图片2");

  await user.click(screen.getByRole("button", { name: "删除图片1" }));
  await waitFor(() => {
    expect(composerText(composer).trim()).toBe("@图片1");
  });
});

test("重新编辑 restores prompt body and assets without duplicating managed mentions", async () => {
  const user = userEvent.setup();
  createFetchMock({
    tasks: [
      {
        id: "task-replay",
        provider_task_id: "provider-replay",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "历史正文\n\n@图片1",
        image_urls_json: "[\"https://example.com/history-image.png\"]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/history.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({ mode: "reference" }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 118,
        display_tokens: 118,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ]
  });

  renderWithPrime(<App />);

  await user.click(await screen.findByRole("button", { name: "重新编辑" }));

  const composer = getComposer(/使用@可快速引用上传的文件/i);
  expect(composerText(composer)).toContain("历史正文");
  expect(composerText(composer)).toContain("@图片1");
  expect(composerText(composer)).toContain("@基准视频");
  expect((await screen.findAllByText("1 个文件")).length).toBeGreaterThan(0);
  expect(screen.getByText("基准视频")).toBeInTheDocument();
  expect(document.querySelector('.chatbox-upload__asset-card--video .chatbox-upload__asset-name')?.textContent).toBe("基准视频");
  expect(document.querySelector('.chatbox-upload__asset-card--video.is-locked')).toBeTruthy();
});

test("复用尾帧缩略图 resets composer into frame mode with the returned tail frame as 首帧1", async () => {
  const user = userEvent.setup();
  createFetchMock({
    tasks: [
      {
        id: "task-tail-frame",
        provider_task_id: "provider-tail-frame",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "上一段视频",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "https://example.com/last-frame.png",
        result_video_url: "https://example.com/history.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({ mode: "reference", return_last_frame: true }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 118,
        display_tokens: 118,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ]
  });

  renderWithPrime(<App />);

  await user.click(await screen.findByRole("button", { name: "复用尾帧缩略图" }));

  expect(screen.getAllByRole("button", { name: "首尾帧" })[0]).toHaveClass("chatbox-rail__mode", { exact: false });
  expect(screen.getByText("首帧1")).toBeInTheDocument();
  expect(screen.queryByText("尾帧1")).not.toBeInTheDocument();

  const composer = getComposer(/输入你想要生成的内容画面/i);
  expect(composerText(composer)).toContain("@首帧1");
});

test("shows both first and last frame chips after selecting frame files", async () => {
  const user = userEvent.setup();
  createFetchMock();

  const { container } = renderWithPrime(<App />);

  await user.click(await screen.findByRole("button", { name: "首尾帧" }));

  await waitFor(() => {
    expect(container.querySelectorAll('.chatbox-upload--frame input[type="file"]').length).toBe(2);
  });

  const inputs = container.querySelectorAll('.chatbox-upload--frame input[type="file"]');
  await user.upload(inputs[0] as HTMLInputElement, new File(["first"], "first.png", { type: "image/png" }));
  await user.upload(inputs[1] as HTMLInputElement, new File(["last"], "last.png", { type: "image/png" }));

  expect(screen.getByText("首帧1")).toBeInTheDocument();
  expect(screen.getByText("尾帧1")).toBeInTheDocument();
  const composer = getComposer(/输入你想要生成的内容画面/i);
  expect(composerText(composer)).toContain("@首帧1");
  expect(composerText(composer)).toContain("@尾帧1");
});

test("uploads reference image, video, and audio with reference usage and includes all asset urls in the task request", async () => {
  const user = userEvent.setup();
  const fetchMock = createFetchMock({
    uploadResponses: [
      { asset_id: "asset-image", url: "https://example.com/image.png", filename: "image.png", content_type: "image/png", size: 10, usage: "reference" },
      { asset_id: "asset-video", url: "https://example.com/video.mp4", filename: "video.mp4", content_type: "video/mp4", size: 10, usage: "reference" },
      { asset_id: "asset-audio", url: "https://example.com/audio.mp3", filename: "audio.mp3", content_type: "audio/mpeg", size: 10, usage: "reference" }
    ],
    createResponses: [
      {
        id: "task-reference-assets",
        provider_task_id: "provider-reference-assets",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        status: "submitted",
        prompt: "多模态参考测试",
        image_urls_json: "[\"https://example.com/image.png\"]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ]
  });

  const { container } = renderWithPrime(<App />);

  await waitFor(() => {
    expect(container.querySelectorAll('.chatbox-upload--reference input[type="file"]').length).toBe(1);
  });

  const input = container.querySelector('.chatbox-upload--reference input[type="file"]') as HTMLInputElement;
  await user.upload(input, [
    new File(["img"], "image.png", { type: "image/png" }),
    new File(["video"], "video.mp4", { type: "video/mp4" }),
    new File(["audio"], "audio.mp3", { type: "audio/mpeg" })
  ]);

  const composer = getComposer(/使用@可快速引用上传的文件/i);
  expect(composerText(composer)).toContain("@图片1");
  expect(composerText(composer)).toContain("@视频1");
  expect(composerText(composer)).toContain("@音频1");
  await user.type(composer, "多模态参考测试");
  await user.click(screen.getByRole("button", { name: "生成" }));

  await waitFor(() => {
    expect(findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST")).toBeTruthy();
  });

  const uploadCalls = fetchMock.mock.calls.filter(
    ([input, init]) => String(input).endsWith("/assets") && String(init?.method ?? "GET").toUpperCase() === "POST"
  );
  expect(uploadCalls).toHaveLength(3);
  expect(uploadCalls.map(([, init]) => ((init?.body as FormData).get("usage")))).toEqual(["reference", "reference", "reference"]);

  const createRequest = findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST");
  const requestBody = JSON.parse(String(createRequest?.[1]?.body));
  const referencedURLs = Array.isArray(requestBody.asset_references)
    ? requestBody.asset_references.map((item: { url?: string }) => item.url).filter(Boolean)
    : [];
  expect(requestBody.image_urls ?? referencedURLs).toContain("https://example.com/image.png");
  expect(requestBody.video_urls ?? referencedURLs).toContain("https://example.com/video.mp4");
  expect(requestBody.audio_urls ?? referencedURLs).toContain("https://example.com/audio.mp3");
});

test("submit keeps leading whitespace while trimming trailing whitespace", async () => {
  const user = userEvent.setup();
  const fetchMock = createFetchMock({
    createResponses: [
      {
        id: "task-leading-whitespace",
        provider_task_id: "provider-leading-whitespace",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        status: "submitted",
        prompt: "  前置空格",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ]
  });

  renderWithPrime(<App />);

  const composer = await findComposer(/使用@可快速引用上传的文件/i);
  await user.click(composer);
  await user.keyboard("  前置空格   ");
  await user.click(screen.getByRole("button", { name: "生成" }));

  await waitFor(() => {
    expect(findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST")).toBeTruthy();
  });

  const createRequest = findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST");
  const requestBody = JSON.parse(String(createRequest?.[1]?.body));
  expect(requestBody.prompt).toBe("前置空格");
});

test("重新编辑 restores composer state for creating draft tasks", async () => {
  const user = userEvent.setup();
  let resolveCreate: ((value: unknown) => void) | null = null;

  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      const method = String(init?.method ?? "GET").toUpperCase();

      if (path.endsWith("/auth/session") && method === "GET") {
        return Promise.resolve(mockResponse({ authenticated: true }));
      }
      if (path.endsWith("/models/capabilities") && method === "GET") {
        return Promise.resolve(mockResponse(buildCapabilityPayload()));
      }
      if (path.includes("/video-tasks?") && method === "GET") {
        return Promise.resolve(mockResponse([]));
      }
      if (path.endsWith("/assets") && method === "POST") {
        return Promise.resolve(
          mockResponse({
            asset_id: "asset-image",
            url: "https://example.com/image.png",
            filename: "image.png",
            content_type: "image/png",
            size: 10,
            usage: "reference"
          })
        );
      }
      if (path.endsWith("/video-tasks/preflight") && method === "POST") {
        return Promise.resolve(mockResponse({ ready: true }));
      }
      if (path.endsWith("/video-tasks") && method === "POST") {
        return new Promise((resolve) => {
          resolveCreate = resolve;
        });
      }
      return Promise.reject(new Error(`unexpected fetch: ${method} ${path}`));
    })
  );

  const { container } = renderWithPrime(<App />);
  await waitFor(() => {
    expect(container.querySelector('.chatbox-upload--reference input[type="file"]')).not.toBeNull();
  });

  const uploadInput = container.querySelector('.chatbox-upload--reference input[type="file"]') as HTMLInputElement;
  await user.upload(uploadInput, new File(["img"], "demo.png", { type: "image/png" }));
  const draftComposer = getComposer(/使用@可快速引用上传的文件/i);
  await user.click(draftComposer);
  await user.keyboard("{Meta>}a{/Meta}{Backspace}草稿回放 @图片1");
  await user.click(screen.getByRole("button", { name: "生成" }));

  expect((await screen.findAllByText("正在创建任务")).length).toBeGreaterThan(0);
  await user.click(screen.getByRole("button", { name: "重新编辑" }));

  const composer = getComposer(/使用@可快速引用上传的文件/i);
  expect(composerText(composer)).toContain("草稿回放");
  expect(composerText(composer)).toContain("@图片1");
  expect((await screen.findAllByText("1 个文件")).length).toBeGreaterThan(0);

  await act(async () => {
    resolveCreate?.(
      mockResponse({
        id: "task-draft-resolved",
        provider_task_id: "provider-draft-resolved",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "submitted",
        prompt: "草稿回放 @图片1",
        image_urls_json: "[\"https://example.com/image.png\"]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 0,
        display_tokens: 120,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      })
    );
  });
});

test("重新生成 submits restored urls without re-uploading assets", async () => {
  const user = userEvent.setup();
  const fetchMock = createFetchMock({
    tasks: [
      {
        id: "task-history-regenerate",
        provider_task_id: "provider-history-regenerate",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "历史素材回放\n\n@图片1",
        image_urls_json: "[\"https://example.com/history-image.png\"]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/history-result.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{\"mode\":\"reference\"}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 90,
        display_tokens: 90,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ],
    createResponses: [
      {
        id: "task-history-regenerate-new",
        provider_task_id: "provider-history-regenerate-new",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "submitted",
        prompt: "历史素材回放\n\n@图片1",
        image_urls_json: "[\"https://example.com/history-image.png\"]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 0,
        display_tokens: 100,
        created_at: "2026-04-07T00:01:00Z",
        updated_at: "2026-04-07T00:01:00Z"
      }
    ]
  });

  renderWithPrime(<App />);

  await user.click(await screen.findByRole("button", { name: "重新生成" }));

  await waitFor(() => {
    expect(findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST")).toBeTruthy();
  });

  const uploadCalls = fetchMock.mock.calls.filter(
    ([input, init]) => String(input).endsWith("/assets") && String(init?.method ?? "GET").toUpperCase() === "POST"
  );
  expect(uploadCalls).toHaveLength(0);

  const createRequest = findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST");
  const requestBody = JSON.parse(String(createRequest?.[1]?.body));
  expect(requestBody.image_urls).toEqual(["https://example.com/history-image.png"]);
});

test("重新生成 preserves manual seed from replay params", async () => {
  const user = userEvent.setup();
  const fetchMock = createFetchMock({
    tasks: [
      {
        id: "task-manual-seed",
        provider_task_id: "provider-manual-seed",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "手动 seed 回放",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/history-result.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({ mode: "reference", seed: 9876, seed_origin: "manual" }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 90,
        display_tokens: 90,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ],
    createResponses: [
      {
        id: "task-manual-seed-new",
        provider_task_id: "provider-manual-seed-new",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "submitted",
        prompt: "手动 seed 回放",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 0,
        display_tokens: 100,
        created_at: "2026-04-07T00:01:00Z",
        updated_at: "2026-04-07T00:01:00Z"
      }
    ]
  });

  renderWithPrime(<App />);

  await user.click(await screen.findByRole("button", { name: "重新生成" }));

  await waitFor(() => {
    expect(findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST")).toBeTruthy();
  });

  const createRequest = findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST");
  const requestBody = JSON.parse(String(createRequest?.[1]?.body));
  expect(requestBody.seed).toBe(9876);
  expect(requestBody.seed_origin).toBe("manual");
});

test("auto seed rotates only when 重新生成 executes", async () => {
  const user = userEvent.setup();
  const randomSpy = vi.spyOn(Math, "random");
  randomSpy.mockReturnValueOnce(0.1).mockReturnValueOnce(0.2);

  const fetchMock = createFetchMock({
    tasks: [
      {
        id: "task-auto-seed",
        provider_task_id: "provider-auto-seed",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "自动 seed 回放",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/history-result.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({ mode: "reference", seed_origin: "auto" }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 90,
        display_tokens: 90,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ],
    createResponses: [
      {
        id: "task-auto-seed-new-1",
        provider_task_id: "provider-auto-seed-new-1",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "submitted",
        prompt: "自动 seed 回放",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 0,
        display_tokens: 100,
        created_at: "2026-04-07T00:01:00Z",
        updated_at: "2026-04-07T00:01:00Z"
      },
      {
        id: "task-auto-seed-new-2",
        provider_task_id: "provider-auto-seed-new-2",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "submitted",
        prompt: "自动 seed 回放",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 0,
        display_tokens: 100,
        created_at: "2026-04-07T00:02:00Z",
        updated_at: "2026-04-07T00:02:00Z"
      }
    ]
  });

  renderWithPrime(<App />);

  await screen.findByText("自动 seed 回放");
  const randomCallsBeforeReplay = Math.random.mock.calls.length;

  await user.click(await screen.findByRole("button", { name: "重新编辑" }));
  expect(Math.random.mock.calls.length).toBeGreaterThanOrEqual(randomCallsBeforeReplay);
  expect(composerText(getComposer(/使用@可快速引用上传的文件/i))).toContain("自动 seed 回放");

  await user.click((await screen.findAllByRole("button", { name: "重新生成" }))[0]!);
  await user.click((await screen.findAllByRole("button", { name: "重新生成" }))[0]!);

  await waitFor(() => {
    const createCalls = fetchMock.mock.calls.filter(
      ([input, init]) => String(input).endsWith("/video-tasks") && String(init?.method ?? "GET").toUpperCase() === "POST"
    );
    expect(createCalls).toHaveLength(2);
  });

  const createCalls = fetchMock.mock.calls.filter(
    ([input, init]) => String(input).endsWith("/video-tasks") && String(init?.method ?? "GET").toUpperCase() === "POST"
  );
  const firstBody = JSON.parse(String(createCalls[0]?.[1]?.body));
  const secondBody = JSON.parse(String(createCalls[1]?.[1]?.body));
  expect(firstBody.seed_origin).toBe("auto");
  expect(secondBody.seed_origin).toBe("auto");
  expect(firstBody.seed).not.toBe(secondBody.seed);
  expect(Math.random.mock.calls.length).toBeGreaterThanOrEqual(randomCallsBeforeReplay + 2);
});

test("重新编辑 restores auto seed provenance so composer submit keeps auto origin", async () => {
  const user = userEvent.setup();
  const randomSpy = vi.spyOn(Math, "random");
  randomSpy.mockReturnValueOnce(0.15);
  const fetchMock = createFetchMock({
    tasks: [
      {
        id: "task-edit-auto-origin",
        provider_task_id: "provider-edit-auto-origin",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "自动来源回放",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/history-result.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({ mode: "reference", seed: 2468, seed_origin: "auto" }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 90,
        display_tokens: 90,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ],
    createResponses: [
      {
        id: "task-edit-auto-origin-new",
        provider_task_id: "provider-edit-auto-origin-new",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "submitted",
        prompt: "自动来源回放",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 0,
        display_tokens: 100,
        created_at: "2026-04-07T00:01:00Z",
        updated_at: "2026-04-07T00:01:00Z"
      }
    ]
  });

  renderWithPrime(<App />);
  const randomCallsBeforeSubmit = randomSpy.mock.calls.length;

  await user.click(await screen.findByRole("button", { name: "重新编辑" }));
  await user.click(screen.getByRole("button", { name: "生成" }));

  await waitFor(() => {
    expect(findCall(fetchMock, (path, method) => path.endsWith("/video-tasks/edit") && method === "POST")).toBeTruthy();
  });

  const createRequest = findCall(fetchMock, (path, method) => path.endsWith("/video-tasks/edit") && method === "POST");
  const requestBody = JSON.parse(String(createRequest?.[1]?.body));
  expect(requestBody.seed_origin).toBe("auto");
  expect(requestBody.seed).not.toBe(2468);
  expect(requestBody.base_video_url).toBe("https://example.com/history-result.mp4");
  expect(randomSpy.mock.calls.length).toBeGreaterThanOrEqual(randomCallsBeforeSubmit + 1);
});

test("auto-origin task regenerate rotates from replay seed value", async () => {
  const user = userEvent.setup();
  const randomSpy = vi.spyOn(Math, "random");
  randomSpy.mockReturnValueOnce(0.31).mockReturnValueOnce(0.42);
  const fetchMock = createFetchMock({
    tasks: [
      {
        id: "task-auto-seed-rotate-from-value",
        provider_task_id: "provider-auto-seed-rotate-from-value",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "自动 seed 轮换",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/history-result.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({ mode: "reference", seed: 5000, seed_origin: "auto" }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 90,
        display_tokens: 90,
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ],
    createResponses: [
      {
        id: "task-auto-seed-rotate-from-value-1",
        provider_task_id: "provider-auto-seed-rotate-from-value-1",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "submitted",
        prompt: "自动 seed 轮换",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 0,
        display_tokens: 100,
        created_at: "2026-04-07T00:01:00Z",
        updated_at: "2026-04-07T00:01:00Z"
      },
      {
        id: "task-auto-seed-rotate-from-value-2",
        provider_task_id: "provider-auto-seed-rotate-from-value-2",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "submitted",
        prompt: "自动 seed 轮换",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 0,
        display_tokens: 100,
        created_at: "2026-04-07T00:02:00Z",
        updated_at: "2026-04-07T00:02:00Z"
      }
    ]
  });

  renderWithPrime(<App />);
  const randomCallsBeforeRegenerate = randomSpy.mock.calls.length;

  await user.click((await screen.findAllByRole("button", { name: "重新生成" }))[0]!);
  await user.click((await screen.findAllByRole("button", { name: "重新生成" }))[0]!);

  await waitFor(() => {
    const createCalls = fetchMock.mock.calls.filter(
      ([input, init]) => String(input).endsWith("/video-tasks") && String(init?.method ?? "GET").toUpperCase() === "POST"
    );
    expect(createCalls).toHaveLength(2);
  });

  const createCalls = fetchMock.mock.calls.filter(
    ([input, init]) => String(input).endsWith("/video-tasks") && String(init?.method ?? "GET").toUpperCase() === "POST"
  );
  const firstBody = JSON.parse(String(createCalls[0]?.[1]?.body));
  const secondBody = JSON.parse(String(createCalls[1]?.[1]?.body));
  expect(firstBody.seed_origin).toBe("auto");
  expect(secondBody.seed_origin).toBe("auto");
  expect(firstBody.seed).not.toBe(5000);
  expect(secondBody.seed).not.toBe(5000);
  expect(firstBody.seed).not.toBe(secondBody.seed);
  expect(randomSpy.mock.calls.length).toBeGreaterThanOrEqual(randomCallsBeforeRegenerate + 2);
});

test("normal auto-seed submit stores and displays the actual seed value", async () => {
  const user = userEvent.setup();
  const randomSpy = vi.spyOn(Math, "random").mockReturnValue(0);
  const fetchMock = createFetchMock({
    createResponses: [
      {
        id: "task-auto-seed-display",
        provider_task_id: "provider-auto-seed-display",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "submitted",
        prompt: "自动 seed 展示",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 100,
        actual_tokens: 0,
        display_tokens: 100,
        created_at: "2026-04-07T00:01:00Z",
        updated_at: "2026-04-07T00:01:00Z"
      }
    ]
  });

  renderWithPrime(<App />);
  const randomCallsBeforeCreate = randomSpy.mock.calls.length;

  await user.type(await findComposer(/使用@可快速引用上传的文件/i), "自动 seed 展示");
  await user.click(screen.getByRole("button", { name: "生成" }));

  await waitFor(() => {
    expect(findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST")).toBeTruthy();
  });

  const createRequest = findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST");
  const requestBody = JSON.parse(String(createRequest?.[1]?.body));
  expect(requestBody.seed_origin).toBe("auto");
  expect(requestBody.seed).toBe(1);
  expect(await screen.findByText("Seed 1")).toBeInTheDocument();
  expect(randomSpy.mock.calls.length).toBeGreaterThanOrEqual(randomCallsBeforeCreate + 1);
});

test("does not create a frame task until both first and last frame are selected", async () => {
  const user = userEvent.setup();
  const fetchMock = createFetchMock({
    uploadResponses: [
      {
        asset_id: "asset-first",
        url: "https://example.com/first.png",
        filename: "first.png",
        content_type: "image/png",
        size: 100,
        usage: "first-frame"
      }
    ]
  });

  const { container } = renderWithPrime(<App />);

  await user.click(await screen.findByRole("button", { name: "首尾帧" }));

  await waitFor(() => {
    expect(container.querySelectorAll('.chatbox-upload--frame input[type="file"]').length).toBe(2);
  });

  const inputs = container.querySelectorAll('.chatbox-upload--frame input[type="file"]');
  await user.upload(inputs[0] as HTMLInputElement, new File(["first"], "first.png", { type: "image/png" }));

  await user.type(getComposer(/输入你想要生成的内容画面/i), "只上传首帧");
  await user.click(screen.getByRole("button", { name: "生成" }));

  expect(findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST")).toBeFalsy();
});

test("creates one task per requested count value", async () => {
  const user = userEvent.setup();
  const fetchMock = createFetchMock({
    createResponses: [
      {
        id: "task-batch-1",
        provider_task_id: "provider-batch-1",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        status: "submitted",
        prompt: "双份生成",
        image_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      },
      {
        id: "task-batch-2",
        provider_task_id: "provider-batch-2",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        status: "submitted",
        prompt: "双份生成",
        image_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        created_at: "2026-04-07T00:00:01Z",
        updated_at: "2026-04-07T00:00:01Z"
      }
    ]
  });

  renderWithPrime(<App />);

  await user.click(await screen.findByRole("button", { name: "模型参数" }));
  fireEvent.change(screen.getByLabelText("生成数量"), { target: { value: "2" } });

  const composer = getComposer(/使用@可快速引用上传的文件/i);
  await user.type(composer, "双份生成");
  await user.click(screen.getByRole("button", { name: "生成" }));

  await waitFor(() => {
    const createCalls = fetchMock.mock.calls.filter(([input, init]) => String(input).endsWith("/video-tasks") && String(init?.method ?? "GET").toUpperCase() === "POST");
    expect(createCalls).toHaveLength(2);
  });

  expect(document.querySelector(".message-stream__batch")).toBeTruthy();
  expect(screen.getByText("本次生成 2 条结果")).toBeInTheDocument();
  expect(document.querySelectorAll(".prompt-message")).toHaveLength(1);
  expect(document.querySelectorAll(".result-message")).toHaveLength(2);
});

test("persists a succeeded result and then deletes it from the history stream", async () => {
  const user = userEvent.setup();
  const fetchMock = createFetchMock({
    tasks: [
      {
        id: "task-persist",
        provider_task_id: "provider-persist",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        status: "succeeded",
        prompt: "转存后删除",
        image_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/temp.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ],
    persistResponse: {
      id: "task-persist",
      provider_task_id: "provider-persist",
      model: "Doubao-Seedance-2.0",
      executed_model: "Doubao-Seedance-2.0",
      status: "succeeded",
      prompt: "转存后删除",
      image_urls_json: "[]",
      first_frame_url: "",
      last_frame_url: "",
      result_video_url: "https://seedance-example.tos-cn-beijing.volces.com/seedance/videos/2026/04/08/persisted.mp4",
      cover_image_url: "",
      error_code: "",
      error_message: "",
      raw_provider_response_json: "{}",
      fallback_used: false,
      fallback_reason: "",
      persistent_object_key: "seedance/videos/2026/04/08/persisted.mp4",
      persistent_storage_provider: "tos",
      created_at: "2026-04-07T00:00:00Z",
      updated_at: "2026-04-08T00:00:00Z"
    },
    deleteResponse: { deleted: true }
  });

  renderWithPrime(<App />);

  expect(await screen.findByText("转存后删除")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "收藏" }));

  await waitFor(() => {
    expect(screen.queryByRole("button", { name: "收藏" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "删除" })).toBeInTheDocument();
  });

  expect(findCall(fetchMock, (path, method) => path.endsWith("/persist") && method === "POST")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "删除" }));

  await waitFor(() => {
    expect(screen.queryByText("转存后删除")).not.toBeInTheDocument();
  });

  expect(findCall(fetchMock, (path, method) => path.includes("/video-tasks/task-persist") && method === "DELETE")).toBeTruthy();
});

test("uses backend capability defaults when the server advertises a different primary model", async () => {
  const user = userEvent.setup();
  const fetchMock = createFetchMock({
    capabilities: buildCapabilityPayload([
      {
        value: "Doubao-Seedance-2.0-fast",
        label: "Doubao-Seedance-2.0-fast",
        badge: "快速",
        meta: "260128",
        modes: {
          reference: {
            default_resolution: "720p",
            supported_resolutions: ["480p", "720p"],
            default_ratio: "21:9",
            supported_ratios: ["21:9", "16:9"],
            default_duration: 5,
            supported_durations: [4, 5, 8],
            max_count: 8,
            asset_limits: { image: 9, video: 3, audio: 3 },
            supports_generate_audio: true,
            supports_watermark: false,
            supports_return_last_frame: true,
            supports_camera_fixed: false
          },
          frame: {
            default_resolution: "720p",
            supported_resolutions: ["480p", "720p"],
            default_ratio: "16:9",
            supported_ratios: ["16:9"],
            default_duration: 5,
            supported_durations: [4, 5],
            max_count: 8,
            asset_limits: { first_frame: 1, last_frame: 1 },
            supports_generate_audio: true,
            supports_watermark: false,
            supports_return_last_frame: true,
            supports_camera_fixed: false
          }
        }
      }
    ]),
    createResponses: [
      {
        id: "task-server-capability",
        provider_task_id: "provider-server-capability",
        model: "Doubao-Seedance-2.0-fast",
        executed_model: "Doubao-Seedance-2.0-fast",
        status: "submitted",
        prompt: "服务端能力默认值",
        image_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        created_at: "2026-04-07T00:00:00Z",
        updated_at: "2026-04-07T00:00:00Z"
      }
    ]
  });

  renderWithPrime(<App />);

  expect(await screen.findByRole("button", { name: /Doubao-Seedance-2.0-fast/i })).toBeInTheDocument();

  const composer = await findComposer(/使用@可快速引用上传的文件/i);
  await user.type(composer, "服务端能力默认值");
  await user.click(screen.getByRole("button", { name: "生成" }));

  await waitFor(() => {
    expect(findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST")).toBeTruthy();
  });

  const createRequest = findCall(fetchMock, (path, method) => path.endsWith("/video-tasks") && method === "POST");
  const requestBody = JSON.parse(String(createRequest?.[1]?.body));
  expect(requestBody).toMatchObject({
    model: "Doubao-Seedance-2.0-fast",
    ratio: "21:9",
    resolution: "720p"
  });
});

test("switches to frame mode and resets params to frame defaults", async () => {
  const user = userEvent.setup();
  createFetchMock();

  renderWithPrime(<App />);

  await user.click(await screen.findByRole("button", { name: "模型参数" }));
  fireEvent.change(screen.getByLabelText("生成数量"), { target: { value: "2" } });
  fireEvent.change(screen.getByLabelText("时长"), { target: { value: "8" } });
  await user.click(screen.getByRole("button", { name: "9:16" }));
  await user.click(screen.getAllByRole("button", { name: "首尾帧" })[0]);

  expect(screen.getByText("adaptive · 720p · 5秒 · 1条")).toBeInTheDocument();
});
