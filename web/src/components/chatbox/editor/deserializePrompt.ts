import type { ComposerAsset } from "../../../types/app";
import { createEmptyRichComposerDoc, toMentionNode, type RichComposerDoc, type RichComposerInlineNode, type RichComposerParagraphNode } from "./editorTypes";

const MENTION_TOKEN_PATTERN = /@(图片\d+|视频\d+|音频\d+|首帧\d+|尾帧\d+|基准视频)/g;

function appendText(content: RichComposerInlineNode[], value: string) {
  if (!value) {
    return;
  }

  const lastNode = content[content.length - 1];
  if (lastNode?.type === "text") {
    lastNode.text += value;
    return;
  }

  content.push({ type: "text", text: value });
}

function buildParagraph(line: string, assetsByLabel: Map<string, ComposerAsset>): RichComposerParagraphNode {
  const content: RichComposerInlineNode[] = [];
  let cursor = 0;

  for (const match of line.matchAll(MENTION_TOKEN_PATTERN)) {
    const rawToken = match[0] ?? "";
    const index = match.index ?? 0;
    appendText(content, line.slice(cursor, index));

    const asset = assetsByLabel.get(rawToken.slice(1));
    if (asset) {
      content.push(toMentionNode(asset));
    } else {
      appendText(content, rawToken);
    }

    cursor = index + rawToken.length;
  }

  appendText(content, line.slice(cursor));
  return { type: "paragraph", content };
}

export function deserializePrompt(prompt: string, assets: ComposerAsset[]): RichComposerDoc {
  const normalizedPrompt = prompt ?? "";
  if (!normalizedPrompt.trim()) {
    return createEmptyRichComposerDoc();
  }

  const assetsByLabel = new Map(assets.map((asset) => [asset.label, asset]));
  const paragraphs = normalizedPrompt.split("\n").map((line) => buildParagraph(line, assetsByLabel));

  return {
    type: "doc",
    content: paragraphs.length > 0 ? paragraphs : createEmptyRichComposerDoc().content
  };
}
