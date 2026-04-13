import { vi } from "vitest";
import { buildTaskDownloadFilename, triggerBrowserDownload } from "./download";

test("builds a stable task download filename from created time", () => {
  expect(buildTaskDownloadFilename("2026-04-10T08:15:30+08:00")).toBe("seedance-20260410-081530.mp4");
  expect(buildTaskDownloadFilename("")).toMatch(/^seedance-\d{8}-\d{6}\.mp4$/);
});

test("triggers a browser download with the given url and filename", () => {
  const click = vi.fn();
  const anchor = {
    href: "",
    download: "",
    rel: "",
    target: "",
    click
  } as unknown as HTMLAnchorElement;

  const createElementSpy = vi.spyOn(document, "createElement").mockReturnValue(anchor);
  const appendSpy = vi.spyOn(document.body, "appendChild").mockImplementation(() => anchor);
  const removeSpy = vi.spyOn(document.body, "removeChild").mockImplementation(() => anchor);

  triggerBrowserDownload("https://example.com/video.mp4", "seedance-20260410-081530.mp4");

  expect(createElementSpy).toHaveBeenCalledWith("a");
  expect(anchor.href).toBe("https://example.com/video.mp4");
  expect(anchor.download).toBe("seedance-20260410-081530.mp4");
  expect(anchor.rel).toBe("noopener");
  expect(anchor.target).toBe("_blank");
  expect(click).toHaveBeenCalledTimes(1);
  expect(appendSpy).toHaveBeenCalledTimes(1);
  expect(removeSpy).toHaveBeenCalledTimes(1);
});
