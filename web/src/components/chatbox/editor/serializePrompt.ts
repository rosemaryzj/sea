import type { RichComposerDoc, RichComposerInlineNode, RichComposerParagraphNode } from "./editorTypes";

function serializeInlineNode(node: RichComposerInlineNode): string {
  if (node.type === "text") {
    return node.text;
  }

  const label = node.attrs.label?.trim() ?? "";
  return label ? `@${label}` : "";
}

function serializeParagraph(paragraph: RichComposerParagraphNode): string {
  return (paragraph.content ?? []).map(serializeInlineNode).join("").trim();
}

export function serializePrompt(doc: RichComposerDoc): string {
  return (doc.content ?? [])
    .map(serializeParagraph)
    .filter((paragraph) => paragraph.length > 0)
    .join("\n")
    .trim();
}
