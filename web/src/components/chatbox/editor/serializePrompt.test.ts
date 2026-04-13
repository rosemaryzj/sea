import { describe, expect, test } from "vitest";
import { serializePrompt } from "./serializePrompt";
import type { RichComposerDoc } from "./editorTypes";

const plainDoc: RichComposerDoc = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "两只小狗打架" }] }]
};

test("serializes plain text paragraphs into backend prompt text", () => {
  expect(serializePrompt(plainDoc)).toBe("两只小狗打架");
});

test("serializes mixed text and asset mention nodes into @ labels", () => {
  const doc: RichComposerDoc = {
    type: "doc",
    content: [{ type: "paragraph", content: [
      { type: "text", text: "两只小狗打架 " },
      { type: "assetMention", attrs: { id: "asset-1", label: "图片1", kind: "image", slot: "image" } },
      { type: "text", text: " " },
      { type: "assetMention", attrs: { id: "asset-2", label: "视频1", kind: "video", slot: "video" } }
    ] }]
  };

  expect(serializePrompt(doc)).toBe("两只小狗打架 @图片1 @视频1");
});

test("ignores malformed asset mention payloads during serialization", () => {
  const doc: RichComposerDoc = {
    type: "doc",
    content: [{ type: "paragraph", content: [
      { type: "text", text: "主体描述 " },
      { type: "assetMention", attrs: { id: "asset-1", label: "", kind: "image", slot: "image" } }
    ] }]
  };

  expect(serializePrompt(doc)).toBe("主体描述");
});
