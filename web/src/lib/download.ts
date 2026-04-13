import type { TaskItem } from "../types/app";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function buildTaskDownloadFilename(createdAt: string): string {
  const date = createdAt ? new Date(createdAt) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;

  return `seedance-${safeDate.getFullYear()}${pad(safeDate.getMonth() + 1)}${pad(safeDate.getDate())}-${pad(safeDate.getHours())}${pad(safeDate.getMinutes())}${pad(safeDate.getSeconds())}.mp4`;
}

export function triggerBrowserDownload(url: string, filename: string): void {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.target = "_blank";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function downloadTaskVideo(task: TaskItem): void {
  const url = task.resultVideoUrl.trim();
  if (!url) {
    return;
  }

  triggerBrowserDownload(url, buildTaskDownloadFilename(task.createdAt));
}
