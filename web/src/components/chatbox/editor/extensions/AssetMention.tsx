import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import MediaThumb from "../../../shared/MediaThumb";

function AssetMentionView(props: {
  node: {
    attrs: {
      label?: string;
      kind?: "image" | "video" | "audio";
      previewUrl?: string;
    };
  };
}) {
  const { label = "", kind, previewUrl } = props.node.attrs;

  return (
    <NodeViewWrapper
      as="span"
      className="prompt-editor__mention-chip"
      data-testid="asset-mention-chip"
      contentEditable={false}
    >
      <span className="prompt-editor__mention-thumb" aria-hidden="true">
        <MediaThumb
          kind={kind}
          previewUrl={previewUrl}
          label={label}
          mediaClassName="prompt-editor__mention-media"
          iconClassName="prompt-editor__mention-icon"
        />
      </span>
      <span className="prompt-editor__mention-copy">@{label}</span>
    </NodeViewWrapper>
  );
}

const AssetMention = Node.create({
  name: "assetMention",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: { default: "" },
      label: { default: "" },
      kind: { default: "image" },
      slot: { default: "image" },
      previewUrl: { default: "" },
      locked: { default: false }
    };
  },

  parseHTML() {
    return [{ tag: "span[data-asset-mention]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-asset-mention": "",
        "data-label": HTMLAttributes.label ?? ""
      }),
      `@${HTMLAttributes.label ?? ""}`
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(AssetMentionView);
  }
});

export default AssetMention;
