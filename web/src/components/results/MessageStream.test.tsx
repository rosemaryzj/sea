import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import MessageStream from "./MessageStream";
import { renderWithPrime } from "../../test/setup";
import type { TaskItem } from "../../types/app";

const tasks: TaskItem[] = [
  {
    id: "task-1",
    status: "succeeded",
    prompt: "海边的女孩慢动作回眸",
    model: "Doubao-Seedance-2.0",
    executedModel: "Doubao-Seedance-2.0-fast",
    resultVideoUrl: "https://example.com/video.mp4",
    lastFrameUrl: "",
    fallbackUsed: true,
    fallbackReason: "fallback",
    persistentObjectKey: "",
    persistentStorageProvider: "",
    createdAt: "2026-04-07T00:00:00Z",
    batchKey: "batch-1",
    parameters: { mode: "reference", ratio: "16:9", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "" }
  },
  {
    id: "task-2",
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
    createdAt: "2026-04-07T00:00:01Z",
    batchKey: "batch-1",
    parameters: { mode: "reference", ratio: "16:9", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "" }
  }
];

test("renders each task as a prompt message followed by a result message", () => {
  renderWithPrime(<MessageStream tasks={tasks} onEdit={() => undefined} onRegenerate={() => undefined} />);

  expect(document.querySelector(".message-stream")).toBeTruthy();
  expect(screen.getByText("对话记录")).toBeInTheDocument();
  expect(screen.getByText("共 2 条结果")).toBeInTheDocument();
  expect(document.querySelector(".message-stream__batch")).toBeTruthy();
  expect(document.querySelector(".message-stream__prompt-wrap")).toBeTruthy();
  expect(document.querySelector(".message-stream__reply")).toBeTruthy();
  expect(document.querySelector(".message-stream__results--batch")).toBeTruthy();
  expect(screen.getByText("本次生成 2 条结果")).toBeInTheDocument();
  expect(document.querySelectorAll(".prompt-message")).toHaveLength(1);
  expect(document.querySelectorAll(".result-message")).toHaveLength(2);
  expect(screen.getByText("结果 01")).toBeInTheDocument();
  expect(screen.getByText("结果 02")).toBeInTheDocument();
  expect(screen.getAllByText("海边的女孩慢动作回眸")).toHaveLength(1);
  expect(screen.getAllByRole("button", { name: "重新编辑" })).toHaveLength(2);
  expect(screen.getAllByRole("button", { name: "重新生成" })).toHaveLength(2);
});

test("renders a single result group as a left reply column instead of stretching full width", () => {
  renderWithPrime(<MessageStream tasks={[tasks[0]!]} onEdit={() => undefined} onRegenerate={() => undefined} />);

  expect(document.querySelector(".message-stream__reply--single")).toBeTruthy();
  expect(document.querySelector(".message-stream__reply--single-left")).toBeTruthy();
  expect(document.querySelector(".message-stream__reply--single-refined")).toBeTruthy();
  expect(document.querySelector(".message-stream__reply--single-balanced")).toBeTruthy();
  expect(document.querySelector(".message-stream__results--single")).toBeTruthy();
  expect(document.querySelector(".result-message--full-width")).toBeFalsy();
  expect(document.querySelector(".message-stream__results--batch")).toBeFalsy();
});

test("forwards separate edit and regenerate actions", async () => {
  const user = userEvent.setup();
  const onEdit = vi.fn();
  const onRegenerate = vi.fn();
  const onDownload = vi.fn();
  renderWithPrime(<MessageStream tasks={tasks} onEdit={onEdit} onRegenerate={onRegenerate} onDownload={onDownload} />);

  await user.click(screen.getAllByRole("button", { name: "重新编辑" })[0]!);
  await user.click(screen.getAllByRole("button", { name: "重新生成" })[0]!);
  await user.click(screen.getByRole("button", { name: "下载" }));

  expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ id: "task-1" }));
  expect(onRegenerate).toHaveBeenCalledWith(expect.objectContaining({ id: "task-1" }));
  expect(onDownload).toHaveBeenCalledWith(expect.objectContaining({ id: "task-1" }));
});

test("forwards favorite success transition ids to result messages", () => {
  renderWithPrime(
    <MessageStream
      tasks={[tasks[0]!]}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
      persistSuccessTaskIDs={["task-1"]}
    />
  );

  expect(document.querySelector(".result-message--persist-success")).toBeTruthy();
});

test("renders a structured empty state when there are no tasks", () => {
  renderWithPrime(<MessageStream tasks={[]} onEdit={() => undefined} onRegenerate={() => undefined} />);

  expect(document.querySelector(".message-stream__empty-illustration")).toBeTruthy();
  expect(document.querySelector(".message-stream__empty-ghost")).toBeTruthy();
  expect(screen.getByText("暂无内容")).toBeInTheDocument();
  expect(screen.queryByText("开始新的生成")).not.toBeInTheDocument();
  expect(screen.queryByText("结果会按提示词和视频配对显示，新的生成自动追加到底部。")).not.toBeInTheDocument();
});

test("renders stream copy in english when locale is set to en", () => {
  window.localStorage.setItem("seedance.locale", "en");

  renderWithPrime(<MessageStream tasks={tasks} historyLoading onEdit={() => undefined} onRegenerate={() => undefined} />);

  expect(screen.getByText("Conversation")).toBeInTheDocument();
  expect(screen.getByText("Updating")).toBeInTheDocument();
  expect(screen.getByText("2 results")).toBeInTheDocument();
  expect(screen.getByText("Generated 2 results")).toBeInTheDocument();
});

test("does not emit duplicate React key warnings when batch keys repeat in separate groups", () => {
  const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);

  renderWithPrime(
    <MessageStream
      tasks={[
        tasks[0]!,
        {
          ...tasks[1]!,
          id: "task-3",
          batchKey: "batch-2",
          prompt: "新的批次"
        },
        {
          ...tasks[1]!,
          id: "task-4",
          batchKey: "batch-1",
          prompt: "再次复用批次号"
        }
      ]}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
    />
  );

  expect(consoleErrorSpy.mock.calls.some(([message]) => String(message).includes("Encountered two children with the same key"))).toBe(false);
  consoleErrorSpy.mockRestore();
});
