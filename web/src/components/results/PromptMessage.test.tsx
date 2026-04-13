import { screen } from "@testing-library/react";
import PromptMessage from "./PromptMessage";
import { renderWithPrime } from "../../test/setup";
import type { TaskItem } from "../../types/app";

const task: TaskItem = {
  id: "task-1",
  status: "submitted",
  prompt: "@图片1 @图片2 生成一个转场视频，要协调",
  model: "Doubao-Seedance-2.0",
  executedModel: "Doubao-Seedance-2.0",
  resultVideoUrl: "",
  lastFrameUrl: "",
  fallbackUsed: false,
  fallbackReason: "",
  persistentObjectKey: "",
  persistentStorageProvider: "",
  createdAt: "2026-04-07T00:00:00Z",
  replayAssets: [
    {
      id: "asset-image-1",
      slot: "image",
      kind: "image",
      label: "图片1",
      previewUrl: "https://example.com/1.png"
    },
    {
      id: "asset-image-2",
      slot: "image",
      kind: "image",
      label: "图片2",
      previewUrl: "https://example.com/2.png"
    }
  ],
  parameters: {
    mode: "reference",
    ratio: "16:9",
    resolution: "720p",
    duration: 5,
    count: 1,
    generateAudio: true,
    seed: ""
  }
};

test("renders prompt header metadata and prompt details", () => {
  renderWithPrime(<PromptMessage task={task} />);

  expect(document.querySelector(".prompt-message--outgoing")).toBeTruthy();
  expect(document.querySelector(".prompt-message__bubble-shell")).toBeTruthy();
  expect(document.querySelector(".prompt-message__bubble-shell--outgoing")).toBeTruthy();
  expect(document.querySelector(".prompt-message__bubble-shell--outgoing-balanced")).toBeTruthy();
  expect(document.querySelector(".prompt-message__tail")).toBeTruthy();
  expect(document.querySelector(".prompt-message__tail--outgoing")).toBeTruthy();
  expect(document.querySelector(".prompt-message__tail--top-right")).toBeTruthy();
  expect(document.querySelector(".prompt-message__tail--notch")).toBeTruthy();
  expect(document.querySelector(".prompt-message__bubble")).toBeTruthy();
  expect(document.querySelector(".prompt-message__inline")).toBeTruthy();
  expect(document.querySelector(".prompt-message__type-kicker")).toBeTruthy();
  expect(document.querySelector(".prompt-message__type-body")).toBeTruthy();
  expect(document.querySelector(".prompt-message__type-secondary")).toBeTruthy();
  expect(document.querySelector(".prompt-message__type-link")).toBeTruthy();
  expect(document.querySelectorAll(".prompt-message__mention")).toHaveLength(2);
  expect(document.querySelector(".prompt-message__mention-thumb img")).toBeTruthy();
  expect(screen.getByText("@图片1")).toBeInTheDocument();
  expect(screen.getByText("@图片2")).toBeInTheDocument();
  expect(screen.getByText("生成一个转场视频，要协调")).toBeInTheDocument();
  expect(screen.getByText("提示词")).toBeInTheDocument();
  expect(screen.getByText("已提交")).toBeInTheDocument();
  expect(document.querySelector(".prompt-message__meta")).toBeFalsy();
  expect(screen.queryByText("参考生成")).not.toBeInTheDocument();
  expect(screen.queryByText("720p")).not.toBeInTheDocument();
});

test("renders video mentions with a real preview element", () => {
  const videoTask: TaskItem = {
    ...task,
    id: "task-video-1",
    prompt: "@视频1 参考生成一个更具异域风格的版本",
    replayAssets: [
      {
        id: "asset-video-1",
        slot: "video",
        kind: "video",
        label: "视频1",
        previewUrl: "https://example.com/video-1.mp4"
      }
    ]
  };

  const { container } = renderWithPrime(<PromptMessage task={videoTask} />);

  expect(screen.getByText("@视频1")).toBeInTheDocument();
  expect(container.querySelector(".prompt-message__mention-thumb video")).toBeTruthy();
});

test("renders prompt metadata in english when locale is set to en", () => {
  window.localStorage.setItem("seedance.locale", "en");

  renderWithPrime(<PromptMessage task={{ ...task, status: "succeeded" }} />);

  expect(screen.getByText("Prompt")).toBeInTheDocument();
  expect(screen.getByText("Completed")).toBeInTheDocument();
});
