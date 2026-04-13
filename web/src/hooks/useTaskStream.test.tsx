import { act, render } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import useTaskStream from "./useTaskStream";
import type { VideoTaskPayload } from "../types/api";

class MockEventSource {
  static instances: MockEventSource[] = [];

  url: string;
  onopen: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  private listeners = new Map<string, Set<(event: MessageEvent<string>) => void>>();
  closed = false;

  constructor(url: string) {
    this.url = url;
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

  close() {
    this.closed = true;
  }

  emit(type: string, data: unknown) {
    const payload = new MessageEvent("message", {
      data: JSON.stringify(data)
    });
    this.listeners.get(type)?.forEach((listener) => listener(payload));
  }
}

function createTaskPayload(overrides: Partial<VideoTaskPayload> = {}): VideoTaskPayload {
  return {
    id: "task-1",
    provider_task_id: "provider-1",
    model: "Doubao-Seedance-2.0",
    executed_model: "Doubao-Seedance-2.0",
    mode: "reference",
    status: "processing",
    prompt: "测试任务",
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
    updated_at: "2026-04-08T00:00:00Z",
    ...overrides
  };
}

function Harness({
  enabled,
  onTask,
  onTransportChange
}: {
  enabled: boolean;
  onTask: (event: string, payload: VideoTaskPayload) => void;
  onTransportChange: (transport: "idle" | "connecting" | "sse" | "polling") => void;
}) {
  useTaskStream({ enabled, onTask, onTransportChange });
  return null;
}

beforeEach(() => {
  vi.useFakeTimers();
  MockEventSource.instances = [];
  vi.stubGlobal("EventSource", MockEventSource as unknown as typeof EventSource);
});

test("does not open EventSource when disabled", () => {
  const onTask = vi.fn();
  const onTransportChange = vi.fn();

  render(<Harness enabled={false} onTask={onTask} onTransportChange={onTransportChange} />);

  expect(MockEventSource.instances).toHaveLength(0);
  expect(onTransportChange).toHaveBeenCalledWith("idle");
});

test("opens EventSource and forwards task events when enabled", async () => {
  const onTask = vi.fn();
  const onTransportChange = vi.fn();

  render(<Harness enabled={true} onTask={onTask} onTransportChange={onTransportChange} />);

  expect(MockEventSource.instances).toHaveLength(1);
  const source = MockEventSource.instances[0]!;

  await act(async () => {
    source.onopen?.(new Event("open"));
  });

  await act(async () => {
    source.emit("task.updated", createTaskPayload({ id: "task-2", status: "succeeded" }));
  });

  expect(onTransportChange).toHaveBeenCalledWith("connecting");
  expect(onTransportChange).toHaveBeenCalledWith("sse");
  expect(onTask).toHaveBeenCalledWith("task.updated", expect.objectContaining({ id: "task-2", status: "succeeded" }));
});

test("heartbeat events do not forward task updates", async () => {
  const onTask = vi.fn();
  const onTransportChange = vi.fn();

  render(<Harness enabled={true} onTask={onTask} onTransportChange={onTransportChange} />);

  const source = MockEventSource.instances[0]!;
  await act(async () => {
    source.emit("heartbeat", { ts: "2026-04-11T12:00:00Z" });
  });

  expect(onTask).not.toHaveBeenCalled();
});

test("falls back to polling on stream error", async () => {
  const onTask = vi.fn();
  const onTransportChange = vi.fn();

  render(<Harness enabled={true} onTask={onTask} onTransportChange={onTransportChange} />);

  const source = MockEventSource.instances[0]!;
  await act(async () => {
    source.onerror?.(new Event("error"));
  });

  expect(onTransportChange).toHaveBeenCalledWith("polling");
});
