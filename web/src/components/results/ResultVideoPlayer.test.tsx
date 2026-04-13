import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import ResultVideoPlayer from "./ResultVideoPlayer";

const playMock = vi.fn(() => Promise.resolve());
const pauseMock = vi.fn();

beforeEach(() => {
  playMock.mockClear();
  pauseMock.mockClear();

  Object.defineProperty(HTMLMediaElement.prototype, "play", {
    configurable: true,
    writable: true,
    value: playMock
  });

  Object.defineProperty(HTMLMediaElement.prototype, "pause", {
    configurable: true,
    writable: true,
    value: pauseMock
  });
});

test("renders a native video element without forcing crossorigin", () => {
  render(<ResultVideoPlayer src="https://example.com/video.mp4" title="视频预览" playerKey="video-1" />);

  const shell = document.querySelector(".result-message__player-shell") as HTMLDivElement | null;
  const video = document.querySelector(".result-message__video-element") as HTMLVideoElement | null;
  expect(shell?.style.width).toBe("min(100%, 460px)");
  expect(shell?.style.minHeight).toBe("");
  expect(video).toBeTruthy();
  expect(video?.getAttribute("crossorigin")).toBeNull();
  expect(video).toHaveAttribute("src", "https://example.com/video.mp4");
  expect(video?.style.objectFit).toBe("contain");
});

test("renders the lighter prism frame modifiers for the player shell", () => {
  render(<ResultVideoPlayer src="https://example.com/video.mp4" title="视频预览" playerKey="video-1" />);

  const shell = document.querySelector(".result-message__player-shell") as HTMLDivElement | null;
  const player = document.querySelector(".result-message__vidstack-player") as HTMLDivElement | null;

  expect(shell?.classList.contains("result-message__player-shell--prism")).toBe(true);
  expect(player?.classList.contains("result-message__vidstack-player--prism")).toBe(true);
});

test("renders a blurred backdrop layer behind the contained foreground video", () => {
  render(<ResultVideoPlayer src="https://example.com/video.mp4" title="视频预览" playerKey="video-1" />);

  const backdrop = document.querySelector(".result-message__video-backdrop") as HTMLDivElement | null;
  const backdropVideo = document.querySelector(".result-message__video-backdrop-element") as HTMLVideoElement | null;
  const foregroundVideo = document.querySelector(".result-message__video-element") as HTMLVideoElement | null;
  const controls = document.querySelector(".result-message__player-controls") as HTMLDivElement | null;
  const shell = document.querySelector(".result-message__player-shell") as HTMLDivElement | null;

  expect(backdrop).toBeTruthy();
  expect(backdrop?.classList.contains("result-message__video-backdrop--lifted")).toBe(true);
  expect(backdropVideo).toBeTruthy();
  expect(backdropVideo).toHaveAttribute("aria-hidden", "true");
  expect(backdropVideo).toHaveAttribute("src", "https://example.com/video.mp4");
  expect(foregroundVideo?.style.objectFit).toBe("contain");
  expect(controls?.classList.contains("result-message__player-controls--airy")).toBe(true);
  expect(shell?.style.minHeight).toBe("");
});

test("clicking play triggers the underlying video preview", async () => {
  render(<ResultVideoPlayer src="https://example.com/video.mp4" title="视频预览" playerKey="video-1" />);

  const video = document.querySelector(".result-message__video-element") as HTMLVideoElement;
  fireEvent.click(screen.getByRole("button", { name: "预览播放" }));

  expect(playMock).toHaveBeenCalled();
  fireEvent(video, new Event("play"));
  expect(screen.getByRole("button", { name: "暂停预览" })).toBeInTheDocument();
});

test("hover does not start playback", async () => {
  render(<ResultVideoPlayer src="https://example.com/video.mp4" title="视频预览" playerKey="video-1" />);

  const shell = document.querySelector(".result-message__vidstack-player") as HTMLDivElement;
  const video = document.querySelector(".result-message__video-element") as HTMLVideoElement;

  Object.defineProperty(video, "currentTime", {
    configurable: true,
    writable: true,
    value: 2.4
  });
  video.muted = true;

  act(() => {
    fireEvent.mouseEnter(shell);
  });

  expect(video.muted).toBe(true);
  expect(playMock).not.toHaveBeenCalled();
  expect(pauseMock).not.toHaveBeenCalled();
  expect(video.currentTime).toBe(2.4);
});

test("manual playback keeps playing when pointer leaves the player", async () => {
  render(<ResultVideoPlayer src="https://example.com/video.mp4" title="视频预览" playerKey="video-1" />);

  const shell = document.querySelector(".result-message__vidstack-player") as HTMLDivElement;
  const video = document.querySelector(".result-message__video-element") as HTMLVideoElement;

  Object.defineProperty(video, "currentTime", {
    configurable: true,
    writable: true,
    value: 1.7
  });

  fireEvent.click(screen.getByRole("button", { name: "预览播放" }));
  fireEvent(video, new Event("play"));
  playMock.mockClear();
  pauseMock.mockClear();

  act(() => {
    fireEvent.mouseLeave(shell);
  });

  expect(pauseMock).not.toHaveBeenCalled();
  expect(video.currentTime).toBe(1.7);
});

test("clicking the video surface does not toggle playback", async () => {
  render(<ResultVideoPlayer src="https://example.com/video.mp4" title="视频预览" playerKey="video-1" />);

  const gesture = document.querySelector(".result-message__player-gesture") as HTMLDivElement;

  fireEvent.click(gesture);
  expect(playMock).not.toHaveBeenCalled();
  expect(pauseMock).not.toHaveBeenCalled();
});

test("keeps a consistent player stage after metadata loads", () => {
  render(<ResultVideoPlayer src="https://example.com/video.mp4" title="视频预览" playerKey="video-1" />);

  const shell = document.querySelector(".result-message__vidstack-player") as HTMLDivElement;
  const video = document.querySelector(".result-message__video-element") as HTMLVideoElement;

  Object.defineProperty(video, "videoWidth", {
    configurable: true,
    get: () => 1080
  });
  Object.defineProperty(video, "videoHeight", {
    configurable: true,
    get: () => 1920
  });

  fireEvent(video, new Event("loadedmetadata"));

  expect(shell.style.aspectRatio).toBe("1080 / 1920");
});

test("keeps a compact 16:9 player without forcing it toward a square stage", () => {
  render(<ResultVideoPlayer src="https://example.com/video.mp4" title="视频预览" playerKey="video-1" />);

  const shell = document.querySelector(".result-message__player-shell") as HTMLDivElement;
  const player = document.querySelector(".result-message__vidstack-player") as HTMLDivElement;
  const video = document.querySelector(".result-message__video-element") as HTMLVideoElement;

  Object.defineProperty(video, "videoWidth", {
    configurable: true,
    get: () => 1280
  });
  Object.defineProperty(video, "videoHeight", {
    configurable: true,
    get: () => 720
  });

  fireEvent(video, new Event("loadedmetadata"));

  expect(shell.style.width).toBe("min(100%, 460px)");
  expect(shell.style.minHeight).toBe("");
  expect(player.style.aspectRatio).toBe("1280 / 720");
});

test("fullscreen targets the outer player shell instead of the inner stage", async () => {
  render(<ResultVideoPlayer src="https://example.com/video.mp4" title="视频预览" playerKey="video-1" />);

  const shell = document.querySelector(".result-message__player-shell") as HTMLDivElement;
  const player = document.querySelector(".result-message__vidstack-player") as HTMLDivElement;
  const shellFullscreenMock = vi.fn(() => Promise.resolve());
  const playerFullscreenMock = vi.fn(() => Promise.resolve());

  Object.defineProperty(shell, "requestFullscreen", {
    configurable: true,
    value: shellFullscreenMock
  });
  Object.defineProperty(player, "requestFullscreen", {
    configurable: true,
    value: playerFullscreenMock
  });

  fireEvent.click(screen.getByRole("button", { name: "全屏切换" }));

  expect(shellFullscreenMock).toHaveBeenCalledTimes(1);
  expect(playerFullscreenMock).not.toHaveBeenCalled();
});
