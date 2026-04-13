import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BrowserRouter } from "react-router-dom";
import { afterEach, beforeEach, test, vi } from "vitest";
import AppPage, { mergeTaskUpdate } from "./AppPage";
import { renderWithPrime } from "../test/setup";
import { SessionProvider } from "../hooks/useSession";
import type { TaskItem } from "../types/app";

function mockResponse(data: unknown) {
  return {
    ok: true,
    json: async () => ({ code: 0, message: "ok", data, request_id: "r" })
  };
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });
  return { promise, resolve, reject };
}

function flushPromises() {
  return Promise.resolve();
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
      }
    ]
  };
}

function installFetch(options?: {
  capabilities?: ReturnType<typeof buildCapabilityPayload>;
  capabilitiesError?: boolean;
  uploadAsset?: unknown;
  uploadAssetError?: boolean;
  uploadAssetMessage?: string;
  preflight?: unknown;
  preflightError?: boolean;
  tasks?: unknown;
  taskListError?: boolean;
  taskListMessage?: string;
  taskById?: Record<string, unknown>;
  taskListPromise?: Promise<unknown>;
  createTask?: unknown;
  createTaskError?: boolean;
  createTaskPromise?: Promise<unknown>;
  taskByIdError?: boolean;
  taskByIdMessage?: string;
  persistTask?: unknown;
  persistTaskError?: boolean;
  persistTaskMessage?: string;
  deleteTaskError?: boolean;
  deleteTaskMessage?: string;
  logoutError?: boolean;
}) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    const method = String(init?.method ?? "GET").toUpperCase();

    if (path.endsWith("/auth/session") && method === "GET") {
      return Promise.resolve(mockResponse({ authenticated: true }));
    }
    if (path.endsWith("/auth/logout") && method === "POST") {
      if (options?.logoutError) {
        return Promise.reject(new Error("logout failed"));
      }
      return Promise.resolve(mockResponse({}));
    }
    if (path.endsWith("/models/capabilities") && method === "GET") {
      if (options?.capabilitiesError) {
        return Promise.reject(new Error("offline"));
      }
      return Promise.resolve(mockResponse(options?.capabilities ?? buildCapabilityPayload()));
    }
    if (path.endsWith("/assets") && method === "POST") {
      if (options?.uploadAssetError) {
        return Promise.reject(new Error(options.uploadAssetMessage ?? "upload failed"));
      }
      return Promise.resolve(
        mockResponse(
          options?.uploadAsset ?? {
            asset_id: "asset-image-1",
            kind: "image",
            url: "https://example.com/image.png",
            preview_url: "https://example.com/image.png",
            object_key: "seedance/assets/reference/demo.png",
            filename: "demo.png",
            content_type: "image/png",
            size: 128,
            usage: "reference"
          }
        )
      );
    }
    if (path.endsWith("/video-tasks/preflight") && method === "POST") {
      if (options?.preflightError) {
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
      return Promise.resolve(mockResponse(options?.preflight ?? { ready: true }));
    }
    const persistMatch = path.match(/\/video-tasks\/([^/?]+)\/persist$/);
    if (persistMatch && method === "POST") {
      if (options?.persistTaskError) {
        return Promise.reject(new Error(options.persistTaskMessage ?? "persist failed"));
      }
      return Promise.resolve(mockResponse(options?.persistTask ?? options?.taskById?.[persistMatch[1] ?? ""] ?? null));
    }
    const taskMatch = path.match(/\/video-tasks\/([^/?]+)$/);
    if (taskMatch && method === "GET") {
      if (options?.taskByIdError) {
        return Promise.reject(new Error(options.taskByIdMessage ?? "refresh failed"));
      }
      return Promise.resolve(mockResponse(options?.taskById?.[taskMatch[1] ?? ""] ?? null));
    }
    if (taskMatch && method === "DELETE") {
      if (options?.deleteTaskError) {
        return Promise.reject(new Error(options.deleteTaskMessage ?? "delete failed"));
      }
      return Promise.resolve(mockResponse({ deleted: true }));
    }
    if (path.endsWith("/video-tasks") && method === "POST") {
      if (options?.createTaskError) {
        return Promise.reject(new Error("create failed"));
      }
      if (options?.createTaskPromise) {
        return options.createTaskPromise.then((value) => mockResponse(value));
      }
      return Promise.resolve(mockResponse(options?.createTask ?? null));
    }
    if (path.includes("/video-tasks") && method === "GET") {
      if (options?.taskListError) {
        return Promise.reject(new Error(options.taskListMessage ?? "task list failed"));
      }
      if (options?.taskListPromise) {
        return options.taskListPromise.then((value) => mockResponse(value));
      }
      return Promise.resolve(mockResponse(options?.tasks ?? []));
    }

    return Promise.reject(new Error(`unexpected fetch: ${method} ${path}`));
  });

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.restoreAllMocks();
  installFetch();
});

afterEach(() => {
  vi.useRealTimers();
});

test("mergeTaskUpdate preserves unrelated task objects and list order", () => {
  const taskA: TaskItem = {
    id: "task-a",
    status: "succeeded",
    prompt: "任务 A",
    model: "Doubao-Seedance-2.0",
    executedModel: "Doubao-Seedance-2.0",
    resultVideoUrl: "https://example.com/a.mp4",
    lastFrameUrl: "",
    fallbackUsed: false,
    fallbackReason: "",
    persistentObjectKey: "",
    persistentStorageProvider: "",
    estimatedTokens: 100,
    actualTokens: 100,
    displayTokens: 100,
    createdAt: "2026-04-08T00:00:00Z",
    parameters: { mode: "reference", ratio: "16:9", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "" }
  };
  const taskB: TaskItem = {
    ...taskA,
    id: "task-b",
    prompt: "任务 B",
    status: "processing",
    resultVideoUrl: ""
  };
  const updatedTaskB: TaskItem = {
    ...taskB,
    status: "succeeded",
    resultVideoUrl: "https://example.com/b.mp4"
  };

  const next = mergeTaskUpdate([taskA, taskB], updatedTaskB);

  expect(next).toHaveLength(2);
  expect(next[0]).toBe(taskA);
  expect(next[1]).toBe(updatedTaskB);
});

test("automatic polling refreshes only pending tasks without reloading the whole history list", async () => {
  vi.useFakeTimers();
  const fetchMock = installFetch({
    tasks: [
      {
        id: "task-pending",
        provider_task_id: "p-pending",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "processing",
        prompt: "处理中任务",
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
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      },
      {
        id: "task-done",
        provider_task_id: "p-done",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "已完成任务",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/done.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 118,
        display_tokens: 118,
        created_at: "2026-04-08T00:00:01Z",
        updated_at: "2026-04-08T00:00:01Z"
      }
    ],
    taskById: {
      "task-pending": {
        id: "task-pending",
        provider_task_id: "p-pending",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "处理中任务",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/final.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 118,
        display_tokens: 118,
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:02Z"
      }
    }
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await act(async () => {
    await flushPromises();
  });

  expect(screen.getByText("处理中任务")).toBeInTheDocument();
  expect(screen.getByText("已完成任务")).toBeInTheDocument();

  const initialHistoryRequests = fetchMock.mock.calls.filter(([input, init]) => {
    const path = String(input);
    const method = String(init?.method ?? "GET").toUpperCase();
    return method === "GET" && path.includes("/video-tasks?");
  }).length;

  await act(async () => {
    vi.advanceTimersByTime(1500);
    await flushPromises();
  });

  const historyRequests = fetchMock.mock.calls.filter(([input, init]) => {
    const path = String(input);
    const method = String(init?.method ?? "GET").toUpperCase();
    return method === "GET" && path.includes("/video-tasks?");
  });
  const detailRequests = fetchMock.mock.calls.filter(([input, init]) => {
    const path = String(input);
    const method = String(init?.method ?? "GET").toUpperCase();
    return method === "GET" && path.endsWith("/video-tasks/task-pending");
  });

  expect(initialHistoryRequests).toBeGreaterThan(0);
  expect(historyRequests).toHaveLength(initialHistoryRequests);
  expect(detailRequests).toHaveLength(1);
  expect(screen.getByText("已完成任务")).toBeInTheDocument();
});

test("keeps current history visible while topbar filters are reloading", async () => {
  const deferred = createDeferred<unknown>();
  let taskListCalls = 0;

  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    const method = String(init?.method ?? "GET").toUpperCase();

    if (path.endsWith("/auth/session") && method === "GET") {
      return Promise.resolve(mockResponse({ authenticated: true }));
    }
    if (path.endsWith("/models/capabilities") && method === "GET") {
      return Promise.resolve(mockResponse(buildCapabilityPayload()));
    }
    if (path.includes("/video-tasks") && method === "GET") {
      taskListCalls += 1;
      if (taskListCalls === 1) {
        return Promise.resolve(mockResponse([
          {
            id: "task-history-stable",
            provider_task_id: "p-history-stable",
            model: "Doubao-Seedance-2.0",
            executed_model: "Doubao-Seedance-2.0",
            mode: "reference",
            status: "succeeded",
            prompt: "未收藏任务",
            image_urls_json: "[]",
            video_urls_json: "[]",
            audio_urls_json: "[]",
            first_frame_url: "",
            last_frame_url: "",
            result_video_url: "https://example.com/stable.mp4",
            cover_image_url: "",
            error_code: "",
            error_message: "",
            raw_provider_response_json: "{}",
            fallback_used: false,
            fallback_reason: "",
            persistent_object_key: "",
            persistent_storage_provider: "",
            estimated_tokens: 120,
            actual_tokens: 118,
            display_tokens: 118,
            created_at: "2026-04-08T00:00:00Z",
            updated_at: "2026-04-08T00:00:00Z"
          }
        ]));
      }
      return deferred.promise.then((value) => mockResponse(value));
    }

    return Promise.reject(new Error(`unexpected fetch: ${method} ${path}`));
  });

  vi.stubGlobal("fetch", fetchMock);

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  expect(await screen.findByText("未收藏任务")).toBeInTheDocument();

  await userEvent.setup().click(screen.getByRole("button", { name: "仅看收藏" }));

  expect(screen.getByText("未收藏任务")).toBeInTheDocument();
  expect(document.querySelector(".message-stream.is-history-loading")).toBeTruthy();

  deferred.resolve([]);
  await waitFor(() => {
    expect(screen.getByText("暂无内容")).toBeInTheDocument();
  });
});

test("shows a side notice while keeping current history visible when filter reload fails", async () => {
  const user = userEvent.setup();
  let taskListCalls = 0;

  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    const method = String(init?.method ?? "GET").toUpperCase();

    if (path.endsWith("/auth/session") && method === "GET") {
      return Promise.resolve(mockResponse({ authenticated: true }));
    }
    if (path.endsWith("/models/capabilities") && method === "GET") {
      return Promise.resolve(mockResponse(buildCapabilityPayload()));
    }
    if (path.includes("/video-tasks") && method === "GET") {
      taskListCalls += 1;
      if (taskListCalls === 1) {
        return Promise.resolve(mockResponse([
          {
            id: "task-history-stable",
            provider_task_id: "p-history-stable",
            model: "Doubao-Seedance-2.0",
            executed_model: "Doubao-Seedance-2.0",
            mode: "reference",
            status: "succeeded",
            prompt: "失败前的历史任务",
            image_urls_json: "[]",
            video_urls_json: "[]",
            audio_urls_json: "[]",
            first_frame_url: "",
            last_frame_url: "",
            result_video_url: "https://example.com/stable.mp4",
            cover_image_url: "",
            error_code: "",
            error_message: "",
            raw_provider_response_json: "{}",
            fallback_used: false,
            fallback_reason: "",
            persistent_object_key: "",
            persistent_storage_provider: "",
            estimated_tokens: 120,
            actual_tokens: 118,
            display_tokens: 118,
            created_at: "2026-04-08T00:00:00Z",
            updated_at: "2026-04-08T00:00:00Z"
          }
        ]));
      }
      return Promise.reject(new Error("历史记录加载失败，请稍后重试。"));
    }

    return Promise.reject(new Error(`unexpected fetch: ${method} ${path}`));
  });

  vi.stubGlobal("fetch", fetchMock);

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  expect(await screen.findByText("失败前的历史任务")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "仅看收藏" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("历史记录加载失败，请稍后重试。");
  expect(screen.getByText("失败前的历史任务")).toBeInTheDocument();
});

test("loads the next history page without replacing the current results", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    const method = String(init?.method ?? "GET").toUpperCase();

    if (path.endsWith("/auth/session") && method === "GET") {
      return Promise.resolve(mockResponse({ authenticated: true }));
    }
    if (path.endsWith("/models/capabilities") && method === "GET") {
      return Promise.resolve(mockResponse(buildCapabilityPayload()));
    }
    if (path.includes("/video-tasks?") && method === "GET") {
      const url = new URL(path, "http://localhost");
      const page = url.searchParams.get("page");
      const pageSize = url.searchParams.get("page_size");

      if (page === "2" && pageSize === "20") {
        return Promise.resolve(mockResponse(
          Array.from({ length: 5 }, (_, index) => ({
            id: `task-page-2-${index + 1}`,
            provider_task_id: `p-page-2-${index + 1}`,
            model: "Doubao-Seedance-2.0",
            executed_model: "Doubao-Seedance-2.0",
            mode: "reference",
            status: "succeeded",
            prompt: `第二页任务 ${index + 1}`,
            image_urls_json: "[]",
            video_urls_json: "[]",
            audio_urls_json: "[]",
            first_frame_url: "",
            last_frame_url: "",
            result_video_url: `https://example.com/page-2-${index + 1}.mp4`,
            cover_image_url: "",
            error_code: "",
            error_message: "",
            raw_provider_response_json: "{}",
            fallback_used: false,
            fallback_reason: "",
            persistent_object_key: "",
            persistent_storage_provider: "",
            estimated_tokens: 120,
            actual_tokens: 118,
            display_tokens: 118,
            created_at: `2026-04-08T00:01:0${index}Z`,
            updated_at: `2026-04-08T00:01:0${index}Z`
          }))
        ));
      }

      return Promise.resolve(mockResponse(
        Array.from({ length: 20 }, (_, index) => ({
          id: `task-page-1-${index + 1}`,
          provider_task_id: `p-page-1-${index + 1}`,
          model: "Doubao-Seedance-2.0",
          executed_model: "Doubao-Seedance-2.0",
          mode: "reference",
          status: "succeeded",
          prompt: `第一页任务 ${index + 1}`,
          image_urls_json: "[]",
          video_urls_json: "[]",
          audio_urls_json: "[]",
          first_frame_url: "",
          last_frame_url: "",
          result_video_url: `https://example.com/page-1-${index + 1}.mp4`,
          cover_image_url: "",
          error_code: "",
          error_message: "",
          raw_provider_response_json: "{}",
          fallback_used: false,
          fallback_reason: "",
          persistent_object_key: "",
          persistent_storage_provider: "",
          estimated_tokens: 120,
          actual_tokens: 118,
          display_tokens: 118,
          created_at: `2026-04-08T00:00:${String(index).padStart(2, "0")}Z`,
          updated_at: `2026-04-08T00:00:${String(index).padStart(2, "0")}Z`
        }))
      ));
    }

    return Promise.reject(new Error(`unexpected fetch: ${method} ${path}`));
  });

  vi.stubGlobal("fetch", fetchMock);

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  expect(await screen.findByText("第一页任务 1")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "加载更多结果" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "加载更多结果" }));

  expect(await screen.findByText("第二页任务 1")).toBeInTheDocument();
  expect(screen.getByText("共 25 条结果")).toBeInTheDocument();
  expect(screen.getByText("第一页任务 1")).toBeInTheDocument();
});

test("keeps detail polling active for pending tasks even when SSE is connected", async () => {
  class MockEventSource {
    static instances: MockEventSource[] = [];
    onopen: ((event: Event) => void) | null = null;
    onerror: ((event: Event) => void) | null = null;
    private listeners = new Map<string, Set<(event: MessageEvent<string>) => void>>();

    constructor(_url: string) {
      MockEventSource.instances.push(this);
    }

    addEventListener(type: string, listener: (event: MessageEvent<string>) => void) {
      const current = this.listeners.get(type) ?? new Set<(event: MessageEvent<string>) => void>();
      current.add(listener);
      this.listeners.set(type, current);
    }

    removeEventListener(type: string, listener: (event: MessageEvent<string>) => void) {
      this.listeners.get(type)?.delete(listener);
    }

    close() {}

    emit(type: string, data: unknown) {
      const payload = new MessageEvent("message", {
        data: JSON.stringify(data)
      });
      this.listeners.get(type)?.forEach((listener) => listener(payload));
    }
  }

  vi.stubGlobal("EventSource", MockEventSource as unknown as typeof EventSource);
  const fetchMock = installFetch({
    tasks: [
      {
        id: "task-sse",
        provider_task_id: "p-sse",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "processing",
        prompt: "SSE 任务",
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
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ]
  });

  vi.useFakeTimers();

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await act(async () => {
    await flushPromises();
  });

  expect(screen.getByText("SSE 任务")).toBeInTheDocument();
  expect(MockEventSource.instances).toHaveLength(1);

  await act(async () => {
    MockEventSource.instances[0]?.onopen?.(new Event("open"));
    vi.advanceTimersByTime(1500);
    await flushPromises();
    MockEventSource.instances[0]?.emit("task.completed", {
      id: "task-sse",
      provider_task_id: "p-sse",
      model: "Doubao-Seedance-2.0",
      executed_model: "Doubao-Seedance-2.0",
      mode: "reference",
      status: "succeeded",
      prompt: "SSE 任务",
      image_urls_json: "[]",
      video_urls_json: "[]",
      audio_urls_json: "[]",
      first_frame_url: "",
      last_frame_url: "",
      result_video_url: "https://example.com/final.mp4",
      cover_image_url: "",
      error_code: "",
      error_message: "",
      raw_provider_response_json: "{}",
      fallback_used: false,
      fallback_reason: "",
      persistent_object_key: "",
      persistent_storage_provider: "",
      estimated_tokens: 120,
      actual_tokens: 119,
      display_tokens: 119,
      polled_at: "2026-04-11T12:00:00Z",
      refresh_hint: { phase: "processing", next_poll_after_ms: 2500 },
      created_at: "2026-04-08T00:00:00Z",
      updated_at: "2026-04-08T00:00:02Z"
    });
    await flushPromises();
  });

  expect(screen.getByText("实际消耗")).toBeInTheDocument();
  const detailRequests = fetchMock.mock.calls.filter(([input, init]) => {
    const path = String(input);
    const method = String(init?.method ?? "GET").toUpperCase();
    return method === "GET" && path.endsWith("/video-tasks/task-sse");
  });
  expect(detailRequests).toHaveLength(1);
});

test("renders a thin workspace topbar, scrollable result region, and fixed bottom chatbox", async () => {
  const fetchMock = installFetch();

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  expect(await screen.findByRole("button", { name: /退出/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "仅看收藏" })).toBeInTheDocument();
  expect(document.querySelector(".workspace-shell")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar")).toBeTruthy();
  expect(document.querySelector(".workspace-shell__results-stage")).toBeTruthy();
  expect(document.querySelector(".workspace-shell__composer-stage")).toBeTruthy();
  expect(document.querySelector(".message-stream")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell--typography-refined")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input--longform")).toBeTruthy();
  expect(fetchMock.mock.calls.some(([input]) => String(input).includes("time_range=1d"))).toBe(true);
});

test("falls back to an empty history when the history payload is not an array", async () => {
  installFetch({ tasks: { unexpected: true } });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await waitFor(() => {
    expect(document.querySelector(".message-stream__empty-illustration")).toBeTruthy();
    expect(document.querySelector(".message-stream__empty-ghost")).toBeTruthy();
    expect(screen.getByText("暂无内容")).toBeInTheDocument();
  });
});

test("renders uploaded asset card after a successful asset upload response", async () => {
  const user = userEvent.setup();
  installFetch({ tasks: [] });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await screen.findByRole("button", { name: /退出/i });

  const fileInput = document.querySelector('.chatbox-upload--reference input[type="file"]') as HTMLInputElement | null;
  if (!fileInput) {
    throw new Error("reference upload input not found");
  }

  await user.upload(fileInput, new File(["img"], "demo.png", { type: "image/png" }));

  expect(await screen.findByText("图片1")).toBeInTheDocument();
  expect(screen.getByText("1 个文件")).toBeInTheDocument();
  expect(document.querySelector(".chatbox-upload__asset-card")).toBeTruthy();
});

test("shows a side notice when asset upload fails", async () => {
  const user = userEvent.setup();
  installFetch({ tasks: [], uploadAssetError: true, uploadAssetMessage: "素材上传失败，请稍后重试。" });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await screen.findByRole("button", { name: /退出/i });

  const fileInput = document.querySelector('.chatbox-upload--reference input[type="file"]') as HTMLInputElement | null;
  if (!fileInput) {
    throw new Error("reference upload input not found");
  }

  await user.upload(fileInput, new File(["img"], "demo.png", { type: "image/png" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("素材上传失败，请稍后重试。");
});

test("shows english side notice fallbacks when locale is set to en", async () => {
  window.localStorage.setItem("seedance.locale", "en");
  const user = userEvent.setup();
  installFetch({ tasks: [], uploadAssetError: true });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await screen.findByRole("button", { name: /logout/i });

  const fileInput = document.querySelector('.chatbox-upload--reference input[type="file"]') as HTMLInputElement | null;
  if (!fileInput) {
    throw new Error("reference upload input not found");
  }

  await user.upload(fileInput, new File(["img"], "demo.png", { type: "image/png" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Asset upload failed. Try again later.");
});

test("clear all resets only composer state while preserving mode and params", async () => {
  const user = userEvent.setup();
  installFetch({
    tasks: [
      {
        id: "task-editable",
        provider_task_id: "p-editable",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "@图片1 两只小狗在草地上打闹",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/generated.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({
          mode: "reference",
          ratio: "16:9",
          resolution: "720p",
          duration: 5,
          count: 1,
          generate_audio: true,
          asset_references: [
            {
              url: "https://example.com/reference-1.png",
              kind: "image",
              slot: "image",
              label: "图片1",
              asset_id: "history-image-1"
            }
          ]
        }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 118,
        display_tokens: 118,
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ]
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  expect(await screen.findByRole("button", { name: "重新编辑" })).toBeInTheDocument();
  expect(screen.getByText("两只小狗在草地上打闹")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /720p · 5秒 · 1条/ })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "重新编辑" }));

  const input = screen.getByRole("textbox", { name: /使用@可快速引用上传的文件/i });
  expect(input).toHaveTextContent("@图片1 两只小狗在草地上打闹");
  expect(screen.getByText("图片1")).toBeInTheDocument();
  expect(screen.getByText("基准视频")).toBeInTheDocument();
  expect(screen.getByText("编辑视频")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "全部清空" }));

  expect(input).not.toHaveTextContent("@图片1");
  expect(screen.queryByText("编辑视频")).not.toBeInTheDocument();
  expect(screen.queryByText("基准视频")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("已引用附件")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /720p · 5秒 · 1条/ })).toBeInTheDocument();
});

test("loads model capabilities from backend and applies the returned model defaults", async () => {
  const fetchMock = installFetch({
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
    ])
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await waitFor(() => {
    expect(
      fetchMock.mock.calls.some(
        ([input, init]) => String(input).endsWith("/models/capabilities") && String(init?.method ?? "GET").toUpperCase() === "GET"
      )
    ).toBe(true);
  });

  expect(await screen.findByRole("button", { name: /Doubao-Seedance-2.0-fast/i })).toBeInTheDocument();
});

test("falls back to local model capabilities when the backend capability request fails", async () => {
  installFetch({ capabilitiesError: true });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  expect(await screen.findByRole("button", { name: /Doubao-Seedance-2.0/i })).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByText("暂无内容")).toBeInTheDocument();
  });
});

test("keeps the composer expanded even when the history region overflows", async () => {
  const scrollHeightDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
  const clientHeightDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");

  Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
    configurable: true,
    get() {
      if ((this as HTMLElement).classList?.contains("message-stream")) {
        return 1200;
      }
      return scrollHeightDescriptor?.get ? scrollHeightDescriptor.get.call(this) : 0;
    }
  });

  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get() {
      if ((this as HTMLElement).classList?.contains("message-stream")) {
        return 200;
      }
      return clientHeightDescriptor?.get ? clientHeightDescriptor.get.call(this) : 0;
    }
  });

  installFetch({
    tasks: Array.from({ length: 12 }, (_, index) => ({
      id: `task-${index + 1}`,
      provider_task_id: `p-${index + 1}`,
      model: "Doubao-Seedance-2.0",
      executed_model: "Doubao-Seedance-2.0",
      mode: "reference",
      status: "succeeded",
      prompt: `提示词 ${index + 1}`,
      image_urls_json: "[]",
      video_urls_json: "[]",
      audio_urls_json: "[]",
      first_frame_url: "",
      last_frame_url: "",
      result_video_url: "https://example.com/video.mp4",
      cover_image_url: "",
      error_code: "",
      error_message: "",
      raw_provider_response_json: "{}",
      fallback_used: false,
      fallback_reason: "",
      persistent_object_key: "",
      persistent_storage_provider: "",
      estimated_tokens: 100,
      actual_tokens: 100,
      display_tokens: 100,
      created_at: "2026-04-10T11:00:00+08:00",
      updated_at: "2026-04-10T11:00:00+08:00"
    }))
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await waitFor(() => {
    expect(document.querySelector(".message-stream")).toBeTruthy();
  });

  expect(document.querySelector(".chatbox-shell.is-condensed")).toBeFalsy();

  if (scrollHeightDescriptor) {
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", scrollHeightDescriptor);
  }
  if (clientHeightDescriptor) {
    Object.defineProperty(HTMLElement.prototype, "clientHeight", clientHeightDescriptor);
  }
});

test("refreshes a single pending result card without reloading the whole history list", async () => {
  const user = userEvent.setup();
  const fetchMock = installFetch({
    tasks: [
      {
        id: "task-1",
        provider_task_id: "p-1",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "processing",
        prompt: "海边的女孩慢动作回眸",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({ mode: "reference", ratio: "adaptive", resolution: "720p", duration: 5, count: 1, generate_audio: true }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 0,
        display_tokens: 120,
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ],
    taskById: {
      "task-1": {
        id: "task-1",
        provider_task_id: "p-1",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "海边的女孩慢动作回眸",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/final.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({ mode: "reference", ratio: "adaptive", resolution: "720p", duration: 5, count: 1, generate_audio: true }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 118,
        display_tokens: 118,
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:05Z"
      }
    }
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  const refreshButton = await screen.findByRole("button", { name: "刷新当前任务" });
  await user.click(refreshButton);

  await waitFor(() => {
    expect(fetchMock.mock.calls.some(([input]) => String(input).endsWith("/video-tasks/task-1"))).toBe(true);
    expect(screen.queryByText("预览地址")).not.toBeInTheDocument();
    expect(screen.getByText("实际消耗")).toBeInTheDocument();
  });
});

test("shows a side notice when persisting a task fails", async () => {
  const user = userEvent.setup();
  installFetch({
    tasks: [
      {
        id: "task-persist-fail",
        provider_task_id: "p-persist-fail",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "收藏失败任务",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/final.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 118,
        display_tokens: 118,
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ],
    persistTaskError: true,
    persistTaskMessage: "收藏失败，请稍后重试。"
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await user.click(await screen.findByRole("button", { name: "收藏" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("收藏失败，请稍后重试。");
  expect(screen.getByRole("button", { name: "收藏" })).toBeEnabled();
});

test("shows a side notice when deleting a task fails", async () => {
  const user = userEvent.setup();
  installFetch({
    tasks: [
      {
        id: "task-delete-fail",
        provider_task_id: "p-delete-fail",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "删除失败任务",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/final.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 118,
        display_tokens: 118,
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ],
    deleteTaskError: true,
    deleteTaskMessage: "删除失败，请稍后重试。"
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await user.click(await screen.findByRole("button", { name: "删除" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("删除失败，请稍后重试。");
  expect(screen.getByText("删除失败任务")).toBeInTheDocument();
});

test("loads task history when provider metadata is empty", async () => {
  installFetch({
    tasks: [
      {
        id: "task-empty-meta",
        provider_task_id: "p-empty-meta",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "空元数据回放任务",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/result.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 118,
        display_tokens: 118,
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ]
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  expect(await screen.findByText("空元数据回放任务")).toBeInTheDocument();
});

test("hides camera and watermark metadata when provider metadata is missing those fields", async () => {
  installFetch({
    capabilities: buildCapabilityPayload([
      {
        value: "Doubao-Seedance-2.0-fast",
        label: "Doubao-Seedance-2.0-fast",
        badge: "快速",
        meta: "260128",
        modes: {
          reference: {
            default_resolution: "720p",
            supported_resolutions: ["720p"],
            default_ratio: "adaptive",
            supported_ratios: ["adaptive"],
            default_duration: 5,
            supported_durations: [5],
            max_count: 8,
            asset_limits: { image: 9, video: 3, audio: 3 },
            supports_generate_audio: true,
            supports_watermark: false,
            supports_return_last_frame: true,
            supports_camera_fixed: false
          },
          frame: {
            default_resolution: "720p",
            supported_resolutions: ["720p"],
            default_ratio: "adaptive",
            supported_ratios: ["adaptive"],
            default_duration: 5,
            supported_durations: [5],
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
    tasks: [
      {
        id: "task-missing-toggle-meta",
        provider_task_id: "p-missing-toggle-meta",
        model: "Doubao-Seedance-2.0-fast",
        executed_model: "Doubao-Seedance-2.0-fast",
        mode: "frame",
        status: "succeeded",
        prompt: "缺失开关元数据任务",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "https://example.com/first.png",
        last_frame_url: "https://example.com/last.png",
        result_video_url: "https://example.com/result.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({
          mode: "frame",
          ratio: "adaptive",
          resolution: "720p",
          duration: 5,
          count: 1,
          generate_audio: true
        }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 0,
        display_tokens: 120,
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ]
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  expect(await screen.findByText("缺失开关元数据任务")).toBeInTheDocument();
  expect(screen.queryByText("运镜固定 开")).not.toBeInTheDocument();
  expect(screen.queryByText("运镜固定 关")).not.toBeInTheDocument();
  expect(screen.queryByText("水印 开")).not.toBeInTheDocument();
  expect(screen.queryByText("水印 关")).not.toBeInTheDocument();
});

test("preserves processing status from backend payload", async () => {
  installFetch({
    tasks: [
      {
        id: "task-processing-status",
        provider_task_id: "p-processing-status",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "processing",
        prompt: "处理中任务",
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
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ]
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await waitFor(() => {
    expect(document.querySelector(".result-message__status--processing")).toBeTruthy();
  });
});

test("keeps a newly-created draft when initial history responds later", async () => {
  const user = userEvent.setup();
  const listDeferred = createDeferred<unknown>();
  const createDeferredTask = createDeferred<unknown>();

  installFetch({
    taskListPromise: listDeferred.promise,
    createTaskPromise: createDeferredTask.promise,
    createTask: {
      id: "task-created",
      provider_task_id: "p-created",
      model: "Doubao-Seedance-2.0",
      executed_model: "Doubao-Seedance-2.0",
      mode: "reference",
      status: "submitted",
      prompt: "刚创建的草稿任务",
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
      created_at: "2026-04-08T00:00:10Z",
      updated_at: "2026-04-08T00:00:10Z"
    }
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await user.type(screen.getByRole("textbox"), "刚创建的草稿任务");
  await user.click(screen.getByRole("button", { name: "生成" }));

  await act(async () => {
    listDeferred.resolve([
      {
        id: "task-history",
        provider_task_id: "p-history",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "历史任务",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/history.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: "{}",
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 120,
        display_tokens: 120,
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ]);
  });

  expect(await screen.findByText("历史任务")).toBeInTheDocument();
  expect(screen.getByText("刚创建的草稿任务")).toBeInTheDocument();
  expect(screen.getByText("共 2 条结果")).toBeInTheDocument();
  await act(async () => {
    createDeferredTask.resolve({
      id: "task-created",
      provider_task_id: "p-created",
      model: "Doubao-Seedance-2.0",
      executed_model: "Doubao-Seedance-2.0",
      mode: "reference",
      status: "submitted",
      prompt: "刚创建的草稿任务",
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
      created_at: "2026-04-08T00:00:10Z",
      updated_at: "2026-04-08T00:00:10Z"
    });
  });
});

test("keeps submission batches separated even when Date.now returns the same value", async () => {
  const user = userEvent.setup();
  const dateNowSpy = vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);

  installFetch({
    tasks: [],
    createTaskError: true
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  try {
    await user.type(screen.getByRole("textbox"), "同一毫秒内提交");
    await user.click(screen.getByRole("button", { name: "生成" }));
    await user.type(screen.getByRole("textbox"), "同一毫秒内提交");
    await user.click(screen.getByRole("button", { name: "生成" }));

    await waitFor(() => {
      expect(document.querySelectorAll(".message-stream__batch")).toHaveLength(2);
    });
  } finally {
    dateNowSpy.mockRestore();
  }
});

test("runs preflight before create and stops submission when preflight fails", async () => {
  const user = userEvent.setup();
  const fetchMock = installFetch({
    tasks: [],
    preflightError: true
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await user.type(screen.getByRole("textbox"), "预检失败");
  await user.click(screen.getByRole("button", { name: "生成" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("当前账号暂时无法使用视频生成功能，请检查模型权限或稍后重试。");
  expect(fetchMock.mock.calls.some(([input, init]) => String(input).endsWith("/video-tasks/preflight") && String(init?.method ?? "GET").toUpperCase() === "POST")).toBe(true);
  expect(fetchMock.mock.calls.some(([input, init]) => String(input).endsWith("/video-tasks") && String(init?.method ?? "GET").toUpperCase() === "POST")).toBe(false);
});

test("shows generic task failure copy instead of raw provider errors", async () => {
  const user = userEvent.setup();
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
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
      return Promise.resolve(mockResponse({ ready: true }));
    }
    if (path.endsWith("/video-tasks") && method === "POST") {
      return Promise.resolve({
        ok: false,
        json: async () => ({
          code: 500,
          message: `Error code: 400 - {"code":"InvalidParameter","message":"raw sdk error"}`,
          data: null,
          request_id: "r"
        })
      });
    }

    return Promise.reject(new Error(`unexpected fetch: ${method} ${path}`));
  });
  vi.stubGlobal("fetch", fetchMock);

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await user.type(screen.getByRole("textbox"), "创建失败");
  await user.click(screen.getByRole("button", { name: "生成" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("暂时无法生成，请检查模型权限、输入素材或稍后重试。");
  expect((await screen.findAllByText("暂时无法生成，请检查模型权限、输入素材或稍后重试。")).length).toBeGreaterThan(0);
  expect(screen.queryByText(/raw sdk error/i)).not.toBeInTheDocument();
});

test("handles refresh failure without leaving the task in a broken pending state", async () => {
  const user = userEvent.setup();
  installFetch({
    tasks: [
      {
        id: "task-1",
        provider_task_id: "p-1",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "processing",
        prompt: "刷新失败任务",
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
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ],
    taskByIdError: true,
    taskByIdMessage: "刷新失败，请稍后重试。"
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  const refreshButton = await screen.findByRole("button", { name: "刷新当前任务" });
  await user.click(refreshButton);

  await waitFor(() => {
    expect(screen.getByRole("button", { name: "刷新当前任务" })).toBeEnabled();
  });
  expect(await screen.findByRole("alert")).toHaveTextContent("刷新失败，请稍后重试。");
});

test("uses capability-derived extend seconds instead of a hardcoded 4s default", async () => {
  const user = userEvent.setup();
  installFetch({
    capabilities: buildCapabilityPayload([
      {
        value: "Doubao-Seedance-2.0",
        label: "Doubao-Seedance-2.0",
        badge: "推荐",
        meta: "260128",
        modes: {
          reference: {
            default_resolution: "720p",
            supported_resolutions: ["720p"],
            default_ratio: "adaptive",
            supported_ratios: ["adaptive", "16:9"],
            default_duration: 7,
            supported_durations: [6, 7, 8],
            max_count: 8,
            asset_limits: { image: 9, video: 3, audio: 3 },
            supports_generate_audio: true,
            supports_watermark: false,
            supports_return_last_frame: true,
            supports_camera_fixed: false,
            supports_web_search: true,
            supports_execution_timeout: true,
            default_execution_timeout: 172800,
            supported_execution_timeouts: [3600, 7200]
          },
          frame: {
            default_resolution: "720p",
            supported_resolutions: ["720p"],
            default_ratio: "adaptive",
            supported_ratios: ["adaptive", "16:9"],
            default_duration: 7,
            supported_durations: [6, 7, 8],
            max_count: 8,
            asset_limits: { first_frame: 1, last_frame: 1 },
            supports_generate_audio: true,
            supports_watermark: false,
            supports_return_last_frame: true,
            supports_camera_fixed: false,
            supports_web_search: true,
            supports_execution_timeout: true,
            default_execution_timeout: 172800,
            supported_execution_timeouts: [3600, 7200]
          }
        }
      }
    ]),
    tasks: [
      {
        id: "task-extend-source",
        provider_task_id: "p-extend-source",
        model: "Doubao-Seedance-2.0",
        executed_model: "Doubao-Seedance-2.0",
        mode: "reference",
        status: "succeeded",
        prompt: "可延长视频",
        image_urls_json: "[]",
        video_urls_json: "[]",
        audio_urls_json: "[]",
        first_frame_url: "",
        last_frame_url: "",
        result_video_url: "https://example.com/result.mp4",
        cover_image_url: "",
        error_code: "",
        error_message: "",
        raw_provider_response_json: JSON.stringify({
          mode: "reference",
          ratio: "adaptive",
          resolution: "720p",
          duration: 7,
          count: 1,
          generate_audio: true,
          operation: "generate"
        }),
        fallback_used: false,
        fallback_reason: "",
        persistent_object_key: "",
        persistent_storage_provider: "",
        estimated_tokens: 120,
        actual_tokens: 118,
        display_tokens: 118,
        created_at: "2026-04-08T00:00:00Z",
        updated_at: "2026-04-08T00:00:00Z"
      }
    ]
  });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await user.click(await screen.findByRole("button", { name: "延长视频" }));

  expect(await screen.findByText("延长秒数")).toBeInTheDocument();
  expect(screen.getByText("6s")).toBeInTheDocument();
});

test("handles logout failure without throwing unhandled rejections", async () => {
  const user = userEvent.setup();
  installFetch({ logoutError: true });

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await user.click(await screen.findByRole("button", { name: "退出" }));
  expect(screen.getByRole("button", { name: "退出" })).toBeInTheDocument();
});
