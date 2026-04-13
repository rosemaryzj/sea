import React from "react";
import { expect, test, vi } from "vitest";
import { renderWithPrime } from "../../test/setup";
import type { TaskItem } from "../../types/app";

const { promptRenderSpy, resultRenderSpy } = vi.hoisted(() => ({
  promptRenderSpy: vi.fn(),
  resultRenderSpy: vi.fn()
}));

vi.mock("./PromptMessage", async () => {
  const ReactModule = await import("react");
  return {
    default: ReactModule.memo(function MockPromptMessage({ task }: { task: TaskItem }) {
      promptRenderSpy(task.id);
      return <div data-testid={`prompt-${task.id}`}>{task.id}</div>;
    })
  };
});

vi.mock("./ResultMessage", async () => {
  const ReactModule = await import("react");
  return {
    default: ReactModule.memo(function MockResultMessage({ task }: { task: TaskItem }) {
      resultRenderSpy(task.id);
      return <div data-testid={`result-${task.id}`}>{task.id}</div>;
    })
  };
});

test("keeps unchanged prompt/result rows from rerendering during task updates", async () => {
  const { default: MessageStream } = await import("./MessageStream");

  const task1: TaskItem = {
    id: "task-1",
    status: "submitted",
    prompt: "任务一",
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
    batchKey: "batch-1",
    parameters: { mode: "reference", ratio: "16:9", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "" }
  };
  const task2: TaskItem = {
    ...task1,
    id: "task-2",
    createdAt: "2026-04-08T00:00:01Z"
  };

  promptRenderSpy.mockClear();
  resultRenderSpy.mockClear();
  const onRegenerate = vi.fn();

  const { rerender } = renderWithPrime(<MessageStream tasks={[task1, task2]} onRegenerate={onRegenerate} />);

  expect(promptRenderSpy).toHaveBeenCalledTimes(1);
  expect(resultRenderSpy).toHaveBeenCalledTimes(2);

  rerender(
    <MessageStream
      tasks={[
        task1,
        {
          ...task2,
          status: "succeeded",
          resultVideoUrl: "https://example.com/result.mp4",
          actualTokens: 132,
          displayTokens: 132
        }
      ]}
      onRegenerate={onRegenerate}
    />
  );

  expect(promptRenderSpy).toHaveBeenCalledTimes(1);
  expect(resultRenderSpy).toHaveBeenCalledTimes(3);
  expect(resultRenderSpy).toHaveBeenLastCalledWith("task-2");
});
