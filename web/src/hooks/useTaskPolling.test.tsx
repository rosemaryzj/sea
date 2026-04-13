import { act, render } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import useTaskPolling from "./useTaskPolling";
import type { TaskItem } from "../types/app";

const { getVideoTask } = vi.hoisted(() => ({
  getVideoTask: vi.fn()
}));

vi.mock("../lib/api", () => ({
  getVideoTask
}));

function Harness({
  tasks,
  onTaskUpdate
}: {
  tasks: TaskItem[];
  onTaskUpdate: (task: TaskItem) => void;
}) {
  useTaskPolling({ tasks, onTaskUpdate });
  return null;
}

const baseTask: TaskItem = {
  id: "task-1",
  status: "submitted",
  prompt: "海边的女孩慢动作回眸",
  model: "Doubao-Seedance-2.0",
  executedModel: "Doubao-Seedance-2.0",
  resultVideoUrl: "",
  lastFrameUrl: "",
  fallbackUsed: false,
  fallbackReason: "",
  persistentObjectKey: "",
  persistentStorageProvider: "",
  estimatedTokens: 120,
  actualTokens: 0,
  displayTokens: 120,
  createdAt: "2026-04-08T00:00:00Z",
  parameters: { mode: "reference", ratio: "16:9", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "" }
};

function createTaskPayload(overrides: Record<string, unknown> = {}) {
  return {
    id: "task-1",
    status: "processing",
    executed_model: "Doubao-Seedance-2.0",
    result_video_url: "",
    last_frame_url: "",
    fallback_used: false,
    fallback_reason: "",
    persistent_object_key: "",
    persistent_storage_provider: "",
    estimated_tokens: 120,
    actual_tokens: 0,
    display_tokens: 120,
    created_at: "2026-04-08T00:00:00Z",
    ...overrides
  };
}

function flushPromises() {
  return Promise.resolve();
}

beforeEach(() => {
  vi.useFakeTimers();
  getVideoTask.mockReset();
});

test("does not emit a task update when the polled payload has no visible changes", async () => {
  getVideoTask.mockResolvedValue(createTaskPayload({ status: "submitted" }));

  const onTaskUpdate = vi.fn();
  render(<Harness tasks={[baseTask]} onTaskUpdate={onTaskUpdate} />);

  await act(async () => {
    vi.advanceTimersByTime(1500);
    await flushPromises();
  });

  expect(onTaskUpdate).not.toHaveBeenCalled();
  expect(getVideoTask).toHaveBeenCalledTimes(1);
  expect(getVideoTask).toHaveBeenCalledWith("task-1");
});

test("emits updates only for the tasks whose payload changed", async () => {
  getVideoTask.mockResolvedValueOnce({
    id: "task-2",
    status: "succeeded",
    executed_model: "Doubao-Seedance-2.0-fast",
    result_video_url: "https://example.com/result.mp4",
    fallback_used: false,
    fallback_reason: "",
    persistent_object_key: "",
    persistent_storage_provider: "",
    estimated_tokens: 180,
    actual_tokens: 168,
    display_tokens: 168,
    created_at: "2026-04-08T00:00:01Z"
  });

  const onTaskUpdate = vi.fn();
  render(
    <Harness
      tasks={[
        {
          ...baseTask,
          status: "succeeded"
        },
        {
          ...baseTask,
          id: "task-2",
          status: "processing",
          model: "Doubao-Seedance-2.0-fast",
          executedModel: "Doubao-Seedance-2.0-fast",
          estimatedTokens: 180,
          displayTokens: 180,
          createdAt: "2026-04-08T00:00:01Z"
        }
      ]}
      onTaskUpdate={onTaskUpdate}
    />
  );

  await act(async () => {
    vi.advanceTimersByTime(5000);
    await Promise.resolve();
  });

  expect(onTaskUpdate).toHaveBeenCalledTimes(1);
  expect(onTaskUpdate).toHaveBeenCalledWith(
    expect.objectContaining({
      id: "task-2",
      status: "succeeded",
      resultVideoUrl: "https://example.com/result.mp4",
      actualTokens: 168,
      displayTokens: 168
    })
  );
});

test("polls only pending tasks", async () => {
  getVideoTask.mockResolvedValue(createTaskPayload({
    id: "task-2",
    status: "processing",
    executed_model: "Doubao-Seedance-2.0-fast",
    estimated_tokens: 180,
    display_tokens: 180,
    created_at: "2026-04-08T00:00:01Z"
  }));

  const onTaskUpdate = vi.fn();
  render(
    <Harness
      tasks={[
        {
          ...baseTask,
          status: "failed"
        },
        {
          ...baseTask,
          id: "task-2",
          status: "processing",
          model: "Doubao-Seedance-2.0-fast",
          executedModel: "Doubao-Seedance-2.0-fast",
          estimatedTokens: 180,
          displayTokens: 180,
          createdAt: "2026-04-08T00:00:01Z"
        }
      ]}
      onTaskUpdate={onTaskUpdate}
    />
  );

  await act(async () => {
    vi.advanceTimersByTime(1500);
    await flushPromises();
  });

  expect(getVideoTask).toHaveBeenCalledTimes(1);
  expect(getVideoTask).toHaveBeenCalledWith("task-2");
});

test("stops polling after a terminal response", async () => {
  getVideoTask.mockResolvedValueOnce(createTaskPayload({
    status: "succeeded",
    result_video_url: "https://example.com/result.mp4"
  }));

  const onTaskUpdate = vi.fn();
  render(
    <Harness
      tasks={[{
        ...baseTask,
        status: "processing"
      }]}
      onTaskUpdate={onTaskUpdate}
    />
  );

  await act(async () => {
    vi.advanceTimersByTime(1500);
    await flushPromises();
  });

  await act(async () => {
    vi.advanceTimersByTime(10000);
    await flushPromises();
  });

  expect(getVideoTask).toHaveBeenCalledTimes(1);
  expect(onTaskUpdate).toHaveBeenCalledWith(expect.objectContaining({
    id: "task-1",
    status: "succeeded"
  }));
});

test("does not poll the same task concurrently while a request is in flight", async () => {
  let resolveRequest: ((value: ReturnType<typeof createTaskPayload>) => void) | undefined;
  getVideoTask.mockImplementation(() =>
    new Promise((resolve) => {
      resolveRequest = resolve as (value: ReturnType<typeof createTaskPayload>) => void;
    })
  );

  const onTaskUpdate = vi.fn();
  render(<Harness tasks={[{ ...baseTask, status: "processing" }]} onTaskUpdate={onTaskUpdate} />);

  await act(async () => {
    vi.advanceTimersByTime(1500);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(1);

  await act(async () => {
    vi.advanceTimersByTime(6000);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(1);

  await act(async () => {
    resolveRequest?.(createTaskPayload({ status: "processing" }));
    await flushPromises();
  });

  await act(async () => {
    vi.advanceTimersByTime(1500);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(2);
});

test("backs off polling cadence across repeated non-terminal polls", async () => {
  getVideoTask.mockResolvedValue(createTaskPayload({ status: "processing" }));

  const onTaskUpdate = vi.fn();
  render(<Harness tasks={[{ ...baseTask, status: "processing" }]} onTaskUpdate={onTaskUpdate} />);

  await act(async () => {
    vi.advanceTimersByTime(1499);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(0);

  await act(async () => {
    vi.advanceTimersByTime(1);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(1);

  await act(async () => {
    vi.advanceTimersByTime(1499);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(1);

  await act(async () => {
    vi.advanceTimersByTime(1);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(2);

  await act(async () => {
    vi.advanceTimersByTime(1500);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(3);

  await act(async () => {
    vi.advanceTimersByTime(2499);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(3);

  await act(async () => {
    vi.advanceTimersByTime(1);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(4);
});

test("cleans up pending timers when a task is removed from the list", async () => {
  getVideoTask.mockResolvedValue(createTaskPayload({ status: "processing" }));

  const onTaskUpdate = vi.fn();
  const view = render(<Harness tasks={[{ ...baseTask, status: "processing" }]} onTaskUpdate={onTaskUpdate} />);

  await act(async () => {
    vi.advanceTimersByTime(1500);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(1);

  view.rerender(<Harness tasks={[]} onTaskUpdate={onTaskUpdate} />);

  await act(async () => {
    vi.advanceTimersByTime(10000);
    await flushPromises();
  });

  expect(getVideoTask).toHaveBeenCalledTimes(1);
});

test("prefers backend refresh hints over the default backoff cadence", async () => {
  getVideoTask
    .mockResolvedValueOnce(createTaskPayload({
      status: "processing",
      refresh_hint: {
        phase: "processing",
        next_poll_after_ms: 3333
      }
    }))
    .mockResolvedValue(createTaskPayload({ status: "processing" }));

  const onTaskUpdate = vi.fn();
  render(<Harness tasks={[{ ...baseTask, status: "processing" }]} onTaskUpdate={onTaskUpdate} />);

  await act(async () => {
    vi.advanceTimersByTime(1500);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(1);

  await act(async () => {
    vi.advanceTimersByTime(3332);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(1);

  await act(async () => {
    vi.advanceTimersByTime(1);
    await flushPromises();
  });
  expect(getVideoTask).toHaveBeenCalledTimes(2);
});
