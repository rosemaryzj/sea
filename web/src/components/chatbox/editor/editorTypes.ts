import type { AssetKind, AssetSlot, ComposerAsset } from "../../../types/app";

export type RichComposerTextNode = {
  type: "text";
  text: string;
};

export type RichComposerAssetMentionAttrs = {
  id: string;
  label: string;
  kind: AssetKind;
  slot: AssetSlot | "base_video";
  previewUrl?: string;
  locked?: boolean;
};

export type RichComposerAssetMentionNode = {
  type: "assetMention";
  attrs: RichComposerAssetMentionAttrs;
};

export type RichComposerInlineNode = RichComposerTextNode | RichComposerAssetMentionNode;

export type RichComposerParagraphNode = {
  type: "paragraph";
  content: RichComposerInlineNode[];
};

export type RichComposerDoc = {
  type: "doc";
  content: RichComposerParagraphNode[];
};

export function createEmptyRichComposerDoc(): RichComposerDoc {
  return {
    type: "doc",
    content: [{ type: "paragraph", content: [] }]
  };
}

export function toMentionNode(asset: ComposerAsset): RichComposerAssetMentionNode {
  return {
    type: "assetMention",
    attrs: {
      id: asset.id,
      label: asset.label,
      kind: asset.kind,
      slot: asset.locked && asset.label === "基准视频" ? "base_video" : asset.slot,
      previewUrl: asset.previewUrl,
      locked: asset.locked
    }
  };
}

