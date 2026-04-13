import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent, PointerEvent } from "react";

type ResultVideoPlayerProps = {
  src: string;
  title: string;
  playerKey: string;
};

type VideoDimensions = {
  width: number;
  height: number;
};

type IconProps = {
  className?: string;
};

function PlayGlyph({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8.25 6.5c0-.74.81-1.2 1.45-.83l8.04 4.73c.63.37.63 1.29 0 1.66l-8.04 4.73c-.64.37-1.45-.09-1.45-.83V6.5Z" />
    </svg>
  );
}

function PauseGlyph({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8.5 6.25a1 1 0 0 1 1 1v9.5a1 1 0 1 1-2 0v-9.5a1 1 0 0 1 1-1Zm7 0a1 1 0 0 1 1 1v9.5a1 1 0 1 1-2 0v-9.5a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

function VolumeGlyph({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 14.5H3.75a.75.75 0 0 1-.75-.75v-3.5c0-.41.34-.75.75-.75H5.5l4.22-3.18c.5-.38 1.22-.02 1.22.6v10.16c0 .62-.72.98-1.22.6L5.5 14.5Z" />
      <path d="M15.25 9.25a4 4 0 0 1 0 5.5" />
      <path d="M17.8 6.85a7.25 7.25 0 0 1 0 10.3" />
    </svg>
  );
}

function MuteGlyph({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 14.5H3.75a.75.75 0 0 1-.75-.75v-3.5c0-.41.34-.75.75-.75H5.5l4.22-3.18c.5-.38 1.22-.02 1.22.6v10.16c0 .62-.72.98-1.22.6L5.5 14.5Z" />
      <path d="m15 9 4.5 6" />
      <path d="m19.5 9-4.5 6" />
    </svg>
  );
}

function FullscreenGlyph({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 4.75H5.75A1.75 1.75 0 0 0 4 6.5v2.25" />
      <path d="M16 4.75h2.25A1.75 1.75 0 0 1 20 6.5v2.25" />
      <path d="M20 15.5v2.25a1.75 1.75 0 0 1-1.75 1.75H16" />
      <path d="M4 15.5v2.25a1.75 1.75 0 0 0 1.75 1.75H8" />
    </svg>
  );
}

function FullscreenExitGlyph({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 4.75H6.75A1.75 1.75 0 0 0 5 6.5V8.75" />
      <path d="m9 9-4-4" />
      <path d="M15 4.75h2.25A1.75 1.75 0 0 1 19 6.5V8.75" />
      <path d="m15 9 4-4" />
      <path d="M15 19.25h2.25A1.75 1.75 0 0 0 19 17.5v-2.25" />
      <path d="m15 15 4 4" />
      <path d="M9 19.25H6.75A1.75 1.75 0 0 1 5 17.5v-2.25" />
      <path d="m9 15-4 4" />
    </svg>
  );
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "00:00";
  }

  const rounded = Math.floor(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;

  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const DEFAULT_VIDEO_DIMENSIONS: VideoDimensions = { width: 16, height: 9 };
const MAX_PLAYER_WIDTH = 460;
const MAX_PLAYER_HEIGHT = 520;

function getPlayerStageStyle(dimensions: VideoDimensions) {
  const safeWidth = Number.isFinite(dimensions.width) && dimensions.width > 0 ? dimensions.width : DEFAULT_VIDEO_DIMENSIONS.width;
  const safeHeight = Number.isFinite(dimensions.height) && dimensions.height > 0 ? dimensions.height : DEFAULT_VIDEO_DIMENSIONS.height;
  const ratio = safeWidth / safeHeight;
  const stageWidth = Math.min(MAX_PLAYER_WIDTH, MAX_PLAYER_HEIGHT * ratio);

  return {
    shellWidth: `min(100%, ${Number(stageWidth.toFixed(2))}px)`,
    aspectRatio: `${safeWidth} / ${safeHeight}`
  };
}

export default function ResultVideoPlayer({ src, title, playerKey }: ResultVideoPlayerProps) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const backdropVideoRef = useRef<HTMLVideoElement | null>(null);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [dragValue, setDragValue] = useState<number | null>(null);
  const [videoDimensions, setVideoDimensions] = useState<VideoDimensions>(DEFAULT_VIDEO_DIMENSIONS);

  useEffect(() => {
    setPaused(true);
    setMuted(false);
    setFullscreen(false);
    setCurrentTime(0);
    setDuration(0);
    setDragValue(null);
    setVideoDimensions(DEFAULT_VIDEO_DIMENSIONS);
  }, [playerKey, src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    const handleLoadedMetadata = () => {
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      setVideoDimensions({
        width: Number.isFinite(video.videoWidth) && video.videoWidth > 0 ? video.videoWidth : DEFAULT_VIDEO_DIMENSIONS.width,
        height: Number.isFinite(video.videoHeight) && video.videoHeight > 0 ? video.videoHeight : DEFAULT_VIDEO_DIMENSIONS.height
      });
    };
    const handleTimeUpdate = () => setCurrentTime(video.currentTime || 0);
    const handlePlay = () => setPaused(false);
    const handlePause = () => setPaused(true);
    const handleEnded = () => {
      setPaused(true);
      video.currentTime = 0;
      setCurrentTime(0);
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("ended", handleEnded);

    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("ended", handleEnded);
    };
  }, [playerKey, src]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setFullscreen(document.fullscreenElement === shellRef.current);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const effectiveTime = dragValue ?? currentTime;
  const playerStageStyle = useMemo(() => getPlayerStageStyle(videoDimensions), [videoDimensions]);
  const playerShellStyle = { width: playerStageStyle.shellWidth } as const;
  const playerSurfaceStyle = { aspectRatio: playerStageStyle.aspectRatio } as const;
  const progressPercent = useMemo(() => {
    if (safeDuration <= 0) {
      return 0;
    }
    return Math.min(100, Math.max(0, (effectiveTime / safeDuration) * 100));
  }, [effectiveTime, safeDuration]);

  async function playVideo() {
    const video = videoRef.current;
    const backdropVideo = backdropVideoRef.current;
    if (!video) {
      return;
    }

    try {
      if (backdropVideo) {
        backdropVideo.currentTime = video.currentTime || 0;
        await backdropVideo.play().catch(() => undefined);
      }
      await video.play();
    } catch {
      setPaused(true);
    }
  }

  function pauseVideo(resetToStart = false) {
    const video = videoRef.current;
    const backdropVideo = backdropVideoRef.current;
    if (!video) {
      return;
    }

    video.pause();
    backdropVideo?.pause();
    if (resetToStart) {
      video.currentTime = 0;
      if (backdropVideo) {
        backdropVideo.currentTime = 0;
      }
      setCurrentTime(0);
      setDragValue(null);
    }
  }

  function handleTogglePlayback() {
    if (paused) {
      void playVideo();
      return;
    }
    pauseVideo(false);
  }

  function commitSeek(value: number) {
    const video = videoRef.current;
    const backdropVideo = backdropVideoRef.current;
    if (!video) {
      return;
    }
    const safeValue = Number.isFinite(value) ? value : 0;
    video.currentTime = safeValue;
    if (backdropVideo) {
      backdropVideo.currentTime = safeValue;
    }
    setCurrentTime(safeValue);
    setDragValue(null);
  }

  function handleSliderInput(event: ChangeEvent<HTMLInputElement>) {
    const value = Number(event.target.value);
    setDragValue(value);
  }

  function handleSliderCommit(event: ChangeEvent<HTMLInputElement> | PointerEvent<HTMLInputElement>) {
    const target = event.target as HTMLInputElement;
    commitSeek(Number(target.value));
  }

  function handleSliderKeyUp(event: KeyboardEvent<HTMLInputElement>) {
    commitSeek(Number(event.currentTarget.value));
  }

  function handleToggleMuted() {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    video.muted = !video.muted;
    setMuted(video.muted);
  }

  async function handleToggleFullscreen() {
    const shell = shellRef.current;
    if (!shell) {
      return;
    }

    if (document.fullscreenElement) {
      await document.exitFullscreen?.();
      return;
    }

    await shell.requestFullscreen?.();
  }

  return (
    <div ref={shellRef} className="result-message__player-shell result-message__player-shell--prism" style={playerShellStyle}>
      <div className="result-message__vidstack-player result-message__vidstack-player--prism" style={playerSurfaceStyle}>
        <div className="result-message__video-backdrop result-message__video-backdrop--lifted" aria-hidden="true">
          <video
            key={`${playerKey}-backdrop`}
            ref={backdropVideoRef}
            className="result-message__video-backdrop-element"
            aria-hidden="true"
            src={src}
            muted
            preload="metadata"
            playsInline
          />
        </div>
        <video
          key={playerKey}
          ref={videoRef}
          className="result-message__video-element"
          style={{ objectFit: "contain" }}
          title={title}
          src={src}
          preload="metadata"
          playsInline
        />
        <div className="result-message__player-gesture" aria-hidden="true" />
        <div className="result-message__player-scrim" aria-hidden="true" />
        <button
          type="button"
          className={`result-message__player-overlay${paused ? " is-visible" : ""}`}
          aria-label={paused ? "预览播放" : "暂停预览"}
          onClick={handleTogglePlayback}
        >
          {paused ? <PlayGlyph className="result-message__player-overlay-icon" /> : <PauseGlyph className="result-message__player-overlay-icon" />}
        </button>
        <div className="result-message__player-controls result-message__player-controls--airy">
          <button
            type="button"
            className="result-message__player-control"
            aria-label={paused ? "播放" : "暂停"}
            onClick={handleTogglePlayback}
          >
            {paused ? <PlayGlyph className="result-message__player-control-icon" /> : <PauseGlyph className="result-message__player-control-icon" />}
          </button>
          <span className="result-message__player-time">{formatTime(effectiveTime)}</span>
          <div className="result-message__player-progress-shell">
            <div className="result-message__player-progress-track" aria-hidden="true">
              <span className="result-message__player-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
            <input
              className="result-message__player-progress"
              aria-label="视频进度"
              type="range"
              min={0}
              max={safeDuration || 1}
              step={0.1}
              value={safeDuration > 0 ? Math.min(effectiveTime, safeDuration) : 0}
              onChange={handleSliderInput}
              onPointerUp={handleSliderCommit}
              onKeyUp={handleSliderKeyUp}
            />
          </div>
          <span className="result-message__player-time">{formatTime(safeDuration)}</span>
          <button
            type="button"
            className="result-message__player-control"
            aria-label="静音切换"
            onClick={handleToggleMuted}
          >
            {muted ? <MuteGlyph className="result-message__player-control-icon" /> : <VolumeGlyph className="result-message__player-control-icon" />}
          </button>
          <button
            type="button"
            className="result-message__player-control"
            aria-label="全屏切换"
            onClick={() => void handleToggleFullscreen()}
          >
            {fullscreen ? <FullscreenExitGlyph className="result-message__player-control-icon" /> : <FullscreenGlyph className="result-message__player-control-icon" />}
          </button>
        </div>
      </div>
    </div>
  );
}
