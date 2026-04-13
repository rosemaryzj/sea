import { expect, test } from "vitest";
import { deserializePrompt } from "./deserializePrompt";
import type { ComposerAsset } from "../../../types/app";

const referenceAssets: ComposerAsset[] = [
  { id: "image-1", label: "图片1", kind: "image", slot: "image", previewUrl: "https://example.com/1.png" },
  { id: "video-1", label: "视频1", kind: "video", slot: "video", previewUrl: "https://example.com/1.mp4" },
  { id: "first-1", label: "首帧1", kind: "image", slot: "first_frame", previewUrl: "https://example.com/f1.png" },
  { id: "last-1", label: "尾帧1", kind: "image", slot: "last_frame", previewUrl: "https://example.com/l1.png" }
];

test("reconstructs matching inline mentions from prompt tokens", () => {
  const doc = deserializePrompt("两只小狗打架 @图片1 @视频1", referenceAssets);
  const paragraph = doc.content?.[0];

  expect(paragraph?.content?.[1]).toMatchObject({ type: "assetMention", attrs: { id: "image-1", label: "图片1" } });
  expect(paragraph?.content?.[3]).toMatchObject({ type: "assetMention", attrs: { id: "video-1", label: "视频1" } });
});

test("reconstructs first and last frame mentions", () => {
  const doc = deserializePrompt("@首帧1 过渡到 @尾帧1", referenceAssets);
  const paragraph = doc.content?.[0];

  expect(paragraph?.content?.[0]).toMatchObject({ type: "assetMention", attrs: { id: "first-1", label: "首帧1" } });
  expect(paragraph?.content?.[2]).toMatchObject({ type: "assetMention", attrs: { id: "last-1", label: "尾帧1" } });
});

test("keeps unmatched mention tokens as plain text", () => {
  const doc = deserializePrompt("两只小狗打架 @图片9", referenceAssets);
  const paragraph = doc.content?.[0];

  expect(paragraph?.content?.[0]).toMatchObject({ type: "text", text: "两只小狗打架 @图片9" });
});
