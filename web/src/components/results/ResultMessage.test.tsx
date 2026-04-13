import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import ResultMessage from "./ResultMessage";
import { LOCALE_STORAGE_KEY } from "../../i18n/messages";
import { renderWithPrime } from "../../test/setup";
import type { TaskItem } from "../../types/app";

const task: TaskItem = {
  id: "task-1",
  status: "succeeded",
  prompt: "女孩在海边回头",
  replayPromptBody: "女孩在海边回头",
  replayAssets: [
    {
      id: "history-image-1",
      kind: "image",
      slot: "image",
      label: "图片1",
      source: "history",
      url: "https://example.com/history-image.png",
      previewUrl: "https://example.com/history-image.png"
    },
    {
      id: "history-video-1",
      kind: "video",
      slot: "video",
      label: "视频1",
      source: "history",
      url: "https://example.com/history-video.mp4",
      previewUrl: "https://example.com/history-video.mp4"
    }
  ],
  replaySeedOrigin: "manual",
  model: "Doubao-Seedance-2.0",
  executedModel: "Doubao-Seedance-2.0-fast",
  resultVideoUrl: "https://example.com/video.mp4",
  lastFrameUrl: "",
  fallbackUsed: true,
  fallbackReason: "fallback",
  persistentObjectKey: "",
  persistentStorageProvider: "",
  createdAt: "2026-04-07T00:00:00Z",
  parameters: {
    mode: "reference",
    ratio: "16:9",
    resolution: "720p",
    duration: 5,
    count: 2,
    generateAudio: true,
    seed: "12345",
    serviceTier: true,
    cameraFixed: false,
    watermark: true
  },
  estimatedTokens: 120,
  actualTokens: 98,
  displayTokens: 98
};

test("renders complete generation metadata including seed and toggles", () => {
  renderWithPrime(<ResultMessage task={task} onEdit={() => undefined} onRegenerate={() => undefined} />);

  expect(document.querySelector(".result-message--a2")).toBeTruthy();
  expect(document.querySelector(".result-message--incoming")).toBeTruthy();
  expect(document.querySelector(".result-message__bubble-shell")).toBeTruthy();
  expect(document.querySelector(".result-message__bubble-shell--incoming")).toBeTruthy();
  expect(document.querySelector(".result-message__tail")).toBeTruthy();
  expect(document.querySelector(".result-message__tail--incoming")).toBeTruthy();
  expect(document.querySelector(".result-message__tail--top-left")).toBeTruthy();
  expect(document.querySelector(".result-message__tail--notch")).toBeTruthy();
  expect(document.querySelector(".result-message__shell")).toBeTruthy();
  expect(document.querySelector(".result-message__header-main")).toBeTruthy();
  expect(document.querySelector(".result-message__type-title")).toBeTruthy();
  expect(document.querySelector(".result-message__type-secondary")).toBeTruthy();
  expect(document.querySelector(".result-message__meta-strip")).toBeFalsy();
  expect(document.querySelector(".result-message__compact-metadata")).toBeTruthy();
  expect(document.querySelector(".result-message__compact-metadata--a2")).toBeTruthy();
  expect(document.querySelector(".result-message__compact-metadata--harmonized")).toBeTruthy();
  expect(document.querySelector(".result-message__status-dot")).toBeFalsy();
  expect(document.querySelector(".result-message__status--succeeded")).toBeFalsy();
  expect(document.querySelector(".result-message__media-frame")).toBeTruthy();
  expect(document.querySelector(".result-message__media-frame--subtle")).toBeTruthy();
  expect(document.querySelector(".result-message__body--stage-left")).toBeTruthy();
  expect(document.querySelector(".result-message__media-frame--compact-stage")).toBeTruthy();
  expect(document.querySelector(".result-message__media-frame--stage-left")).toBeTruthy();
  expect(document.querySelector(".result-message__video-wrap")).toBeTruthy();
  expect(document.querySelector(".result-message__video-wrap--subtle")).toBeTruthy();
  expect(document.querySelector(".result-message__video-wrap--compact-stage")).toBeTruthy();
  expect(document.querySelector(".result-message__video-wrap--flush-stage")).toBeTruthy();
  expect(document.querySelector(".result-message__player-shell")).toBeTruthy();
  expect(document.querySelector(".result-message__vidstack-player")).toBeTruthy();
  const video = document.querySelector(".result-message__video-element") as HTMLVideoElement | null;
  expect(video).toBeTruthy();
  expect(video?.getAttribute("crossorigin")).toBeNull();
  expect(document.querySelector(".result-message__player-overlay")).toBeTruthy();
  expect(document.querySelector(".result-message__player-controls")).toBeTruthy();
  expect(screen.getByRole("button", { name: "预览播放" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "播放" })).toBeInTheDocument();
  expect(screen.getByRole("slider", { name: "视频进度" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "静音切换" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "全屏切换" })).toBeInTheDocument();
  expect(document.querySelector(".result-message__tv-bezel")).toBeFalsy();
  expect(document.querySelector(".result-message__tv-screen")).toBeFalsy();
  expect(document.querySelector(".result-message__video-frame-refined")).toBeFalsy();
  expect(document.querySelector(".result-message__media-overlay")).toBeFalsy();
  expect(document.querySelector(".result-message__supporting")).toBeTruthy();
  expect(screen.getByText("视频结果")).toBeInTheDocument();
  expect(screen.queryByText("生成完成")).not.toBeInTheDocument();
  expect(screen.getByText("参考生成")).toBeInTheDocument();
  expect(screen.getByText("分辨率 720p")).toBeInTheDocument();
  expect(screen.getByText("比例 16:9")).toBeInTheDocument();
  expect(screen.getByText("时长 5秒")).toBeInTheDocument();
  expect(screen.queryByText("16:9 · 720p · 5秒")).not.toBeInTheDocument();
  expect(screen.getByText("数量 2条")).toBeInTheDocument();
  expect(screen.getByText("音频 开")).toBeInTheDocument();
  expect(screen.getByText("渲染 开")).toBeInTheDocument();
  expect(screen.getByText("Seed 12345")).toBeInTheDocument();
  expect(screen.getByText("运镜固定 关")).toBeInTheDocument();
  expect(screen.getByText("水印 开")).toBeInTheDocument();
  expect(screen.queryByText("临时预览")).not.toBeInTheDocument();
  expect(screen.queryByText("点击播放预览")).not.toBeInTheDocument();
  expect(screen.queryByText("预览地址")).not.toBeInTheDocument();
  expect(screen.queryByText("建议收藏")).not.toBeInTheDocument();
  expect(document.querySelector(".result-message__media-footer")).toBeFalsy();
  expect(screen.queryByText("结果链接为临时预览地址，建议尽快收藏。")).not.toBeInTheDocument();
  expect(screen.getByText("实际消耗")).toBeInTheDocument();
  expect(screen.getByText("98 Tokens")).toBeInTheDocument();
  expect(document.querySelector(".result-message__footer")?.textContent).toContain("实际消耗");
  expect(document.querySelector(".result-message__footer")?.textContent).toContain("98 Tokens");
  expect(document.querySelector(".result-message__footer--harmonized")).toBeTruthy();
  expect(document.querySelector(".result-message__supporting--harmonized")).toBeTruthy();
  expect(screen.getByText("实际执行 Doubao-Seedance-2.0-fast")).toBeInTheDocument();
  expect(document.querySelector(".result-message__note-copy")).toBeTruthy();
  expect(document.querySelector(".result-message__actions-shell")).toBeTruthy();
  expect(document.querySelector(".result-message__actions-shell--feather")).toBeTruthy();
  expect(document.querySelector(".result-message__primary-actions")).toBeTruthy();
  expect(document.querySelector(".result-message__download-cta")).toBeTruthy();
  expect(document.querySelector(".result-message__download-cta--subtle")).toBeTruthy();
  expect(document.querySelector(".result-message__actions-trigger")).toBeFalsy();
  expect(document.querySelector(".result-message__actions-trigger--feather")).toBeFalsy();
  expect(document.querySelector(".result-message__actions-panel")).toBeFalsy();
  expect(document.querySelector(".result-message__actions-panel--a2")).toBeFalsy();
  expect(document.querySelector(".result-message__actions-panel--harmonized")).toBeFalsy();
  expect(document.querySelector(".result-message__actions-panel--feather")).toBeFalsy();
  expect(document.querySelector(".result-message__action-typography")).toBeTruthy();
  expect(document.querySelector(".result-message__action-link")).toBeTruthy();
  expect(document.querySelector(".result-message__actions")).toBeTruthy();
  expect(screen.getByRole("button", { name: "重新编辑" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "编辑视频" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "重新生成" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "下载" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "收藏" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "删除" })).toBeInTheDocument();
});

test("hides unsupported metadata fields instead of guessing defaults", () => {
  renderWithPrime(
    <ResultMessage
      task={{
        ...task,
        parameters: {
          ...task.parameters,
          seed: "",
          cameraFixed: undefined,
          watermark: undefined
        }
      }}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
    />
  );

  expect(screen.queryByText("Seed 12345")).not.toBeInTheDocument();
  expect(screen.queryByText("运镜固定 关")).not.toBeInTheDocument();
  expect(screen.queryByText("水印 开")).not.toBeInTheDocument();
  expect(screen.getByText("音频 开")).toBeInTheDocument();
});

test("does not render restored attachment block in result card", () => {
  renderWithPrime(<ResultMessage task={task} onEdit={() => undefined} onRegenerate={() => undefined} />);

  expect(document.querySelector(".result-message__restored-assets")).toBeFalsy();
  expect(screen.queryByText("已还原素材")).not.toBeInTheDocument();
});

test("renders a batch sequence label when provided", () => {
  renderWithPrime(<ResultMessage task={task} onEdit={() => undefined} onRegenerate={() => undefined} sequenceLabel="结果 01" />);

  expect(screen.getByText("结果 01")).toBeInTheDocument();
});

test("renders a designed state shell for non-succeeded tasks", () => {
  renderWithPrime(
    <ResultMessage
      task={{ ...task, status: "processing", fallbackUsed: false, fallbackReason: "", resultVideoUrl: "" }}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
    />
  );

  expect(document.querySelector(".result-message__state-shell")).toBeTruthy();
  expect(document.querySelector(".result-message__state-kicker")).toBeTruthy();
  expect(document.querySelector(".result-message__state-orbit")).toBeTruthy();
  expect(document.querySelector(".result-message__state-ripple")).toBeTruthy();
  expect(document.querySelector(".result-message__state-ripple--delay")).toBeTruthy();
  expect(document.querySelector(".result-message__refresh-button")).toBeTruthy();
  expect(document.querySelector(".result-message__refresh-button--tool")).toBeTruthy();
  expect(screen.getAllByText("生成中")).toHaveLength(2);
});

test("renders english result copy when locale is set to en", () => {
  window.localStorage.setItem(LOCALE_STORAGE_KEY, "en");

  try {
    renderWithPrime(<ResultMessage task={task} onEdit={() => undefined} onRegenerate={() => undefined} />);

    expect(screen.getByText("Video Result")).toBeInTheDocument();
    expect(screen.getByText("Reference")).toBeInTheDocument();
    expect(screen.getByText("Resolution 720p")).toBeInTheDocument();
    expect(screen.getByText("Rendering On")).toBeInTheDocument();
    expect(screen.getByText("Watermark On")).toBeInTheDocument();
    expect(screen.getByText("Actual usage")).toBeInTheDocument();
    expect(screen.getByText("Executed with Doubao-Seedance-2.0-fast")).toBeInTheDocument();
  } finally {
    window.localStorage.removeItem(LOCALE_STORAGE_KEY);
  }
});

test("renders a failed-state visual variant", () => {
  renderWithPrime(
    <ResultMessage
      task={{ ...task, status: "failed", fallbackReason: "任务失败", fallbackUsed: false, resultVideoUrl: "" }}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
    />
  );

  expect(document.querySelector(".result-message__state-shell--failed")).toBeTruthy();
  expect(document.querySelector(".result-message__state--failed")).toBeTruthy();
  expect(screen.getByText("本次任务未完成")).toBeInTheDocument();
  expect(screen.getAllByText("任务失败")).toHaveLength(2);
});

test("maps provider failure copy to a generic safe placeholder", () => {
  renderWithPrime(
    <ResultMessage
      task={{
        ...task,
        status: "failed",
        fallbackUsed: false,
        resultVideoUrl: "",
        fallbackReason:
          'Error code: 400 - {"code":"InputVideoSensitiveContentDetected.PrivacyInformation","message":"The request failed because the input video may contain real person."}'
      }}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
    />
  );

  expect(screen.getAllByText("暂时无法生成，请检查模型权限、输入素材或稍后重试。")).toHaveLength(2);
});

test("maps provider failure copy to an english safe placeholder when locale is en", () => {
  window.localStorage.setItem(LOCALE_STORAGE_KEY, "en");

  try {
    renderWithPrime(
      <ResultMessage
        task={{
          ...task,
          status: "failed",
          fallbackUsed: false,
          resultVideoUrl: "",
          fallbackReason:
            'Error code: 400 - {"code":"InputVideoSensitiveContentDetected.PrivacyInformation","message":"The request failed because the input video may contain real person."}'
        }}
        onEdit={() => undefined}
        onRegenerate={() => undefined}
      />
    );

    expect(screen.getAllByText("Generation is temporarily unavailable. Check model access, inputs, or try again later.")).toHaveLength(2);
  } finally {
    window.localStorage.removeItem(LOCALE_STORAGE_KEY);
  }
});

test("renders persisted result state once the video has been collected", () => {
  renderWithPrime(
    <ResultMessage
      task={{
        ...task,
        persistentObjectKey: "seedance/videos/2026/04/08/persisted.mp4",
        persistentStorageProvider: "tos"
      }}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
    />
  );

  expect(screen.queryByText("持久地址")).not.toBeInTheDocument();
  expect(screen.queryByText("稳定播放")).not.toBeInTheDocument();
  expect(screen.queryByText("结果链接已收藏到持久存储，可直接播放和下载。")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "收藏" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "已收藏" })).not.toBeInTheDocument();
  expect(screen.queryByText("收藏")).not.toBeInTheDocument();
});

test("renders a favorite transition state while collection is pending", () => {
  renderWithPrime(
    <ResultMessage
      task={task}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
      persistPending
    />
  );

  expect(document.querySelector(".result-message--persist-pending")).toBeTruthy();
  expect(document.querySelector(".result-message__video-wrap--persist-pending")).toBeTruthy();
  expect(document.querySelector(".result-message__favorite-sheen")).toBeTruthy();
  expect(document.querySelector(".result-message__supporting--persist-pending")).toBeTruthy();
  expect(screen.getAllByText("收藏中")).toHaveLength(1);
});

test("renders a favorite success flourish when the result has just been collected", () => {
  renderWithPrime(
    <ResultMessage
      task={{
        ...task,
        persistentObjectKey: "seedance/videos/2026/04/08/persisted.mp4",
        persistentStorageProvider: "tos"
      }}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
      persistJustFinished
    />
  );

  expect(document.querySelector(".result-message--persist-success")).toBeTruthy();
  expect(document.querySelector(".result-message__video-wrap--persist-success")).toBeTruthy();
  expect(document.querySelector(".result-message__favorite-flash")).toBeTruthy();
  expect(document.querySelector(".result-message__supporting--persist-success")).toBeTruthy();
  expect(screen.queryByText("已收藏")).not.toBeInTheDocument();
});

test("hides token usage when neither actual nor estimated values are available", () => {
  renderWithPrime(
    <ResultMessage
      task={{
        ...task,
        actualTokens: 0,
        estimatedTokens: 0,
        displayTokens: 0
      }}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
    />
  );

  expect(screen.queryByText("实际消耗")).not.toBeInTheDocument();
  expect(screen.queryByText("预估消耗")).not.toBeInTheDocument();
  expect(screen.queryByText("待返回")).not.toBeInTheDocument();
});

test("forwards persist and delete actions", async () => {
  const user = userEvent.setup();
  const onPersist = vi.fn();
  const onDelete = vi.fn();
  const onDownload = vi.fn();
  const onEdit = vi.fn();
  const onRegenerate = vi.fn();

  renderWithPrime(
    <ResultMessage
      task={task}
      onEdit={onEdit}
      onRegenerate={onRegenerate}
      onPersist={onPersist}
      onDownload={onDownload}
      onDelete={onDelete}
    />
  );

  await user.click(screen.getByRole("button", { name: "重新编辑" }));
  await user.click(screen.getByRole("button", { name: "重新生成" }));
  await user.click(screen.getByRole("button", { name: "下载" }));
  await user.click(screen.getByRole("button", { name: "收藏" }));
  await user.click(screen.getByRole("button", { name: "删除" }));

  expect(onEdit).toHaveBeenCalledWith(task);
  expect(onRegenerate).toHaveBeenCalledWith(task);
  expect(onDownload).toHaveBeenCalledWith(task);
  expect(onPersist).toHaveBeenCalledWith(task);
  expect(onDelete).toHaveBeenCalledWith(task);
});

test("shows and forwards reuse-last-frame when the result returned a tail frame", async () => {
  const user = userEvent.setup();
  const onReuseLastFrame = vi.fn();

  renderWithPrime(
    <ResultMessage
      task={{ ...task, lastFrameUrl: "https://example.com/last-frame.png" }}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
      onReuseLastFrame={onReuseLastFrame}
    />
  );

  expect(document.querySelector(".result-message__tailframe-chip")).toBeTruthy();
  expect(document.querySelector(".result-message__tailframe-chip-thumb img")?.getAttribute("src")).toBe("https://example.com/last-frame.png");
  expect(screen.getByText("尾帧")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "复用尾帧" })).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "复用尾帧缩略图" }));
  expect(onReuseLastFrame).toHaveBeenCalledWith(expect.objectContaining({ id: "task-1", lastFrameUrl: "https://example.com/last-frame.png" }));
  expect(onReuseLastFrame).toHaveBeenCalledTimes(1);
});

test("forwards manual refresh for pending tasks only", async () => {
  const user = userEvent.setup();
  const onRefresh = vi.fn();

  const { rerender } = renderWithPrime(
    <ResultMessage
      task={{ ...task, status: "processing", fallbackUsed: false, fallbackReason: "", resultVideoUrl: "" }}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
      onRefresh={onRefresh}
    />
  );

  await user.click(screen.getByRole("button", { name: "刷新当前任务" }));
  expect(onRefresh).toHaveBeenCalledWith(
    expect.objectContaining({
      id: "task-1",
      status: "processing"
    })
  );

  rerender(
    <ResultMessage
      task={task}
      onEdit={() => undefined}
      onRegenerate={() => undefined}
      onRefresh={onRefresh}
    />
  );

  expect(screen.queryByRole("button", { name: "刷新当前任务" })).not.toBeInTheDocument();
});
