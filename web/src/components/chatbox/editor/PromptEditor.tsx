import { useEffect, useRef, useState } from "react";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";
import { EditorContent, useEditor } from "@tiptap/react";
import AssetMention from "./extensions/AssetMention";
import type { RichComposerDoc } from "./editorTypes";
import type { ComposerAsset } from "../../../types/app";
import { useI18n } from "../../../i18n/provider";
import MediaThumb from "../../shared/MediaThumb";

type MentionPanelAnchor = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

type PromptEditorProps = {
  doc: RichComposerDoc;
  assets?: ComposerAsset[];
  placeholder?: string;
  ariaLabel?: string;
  contentClassName?: string;
  editable?: boolean;
  mentionOpenSignal?: number;
  mentionPanelAnchor?: MentionPanelAnchor | null;
  onInsertAsset?: (asset: ComposerAsset) => void;
  onFocusChange?: (focused: boolean) => void;
  onSubmit?: () => void;
  onDocChange: (doc: RichComposerDoc) => void;
};

export default function PromptEditor({
  doc,
  assets = [],
  placeholder = "",
  ariaLabel,
  contentClassName = "",
  editable = true,
  mentionOpenSignal = 0,
  mentionPanelAnchor = null,
  onInsertAsset,
  onFocusChange,
  onSubmit,
  onDocChange
}: PromptEditorProps) {
  const { t } = useI18n();
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionActiveIndex, setMentionActiveIndex] = useState(0);
  const [mentionPanelMode, setMentionPanelMode] = useState<"editor" | "trigger">("editor");
  const mentionOpenSignalRef = useRef(mentionOpenSignal);
  const blurCloseTimerRef = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        blockquote: false,
        bulletList: false,
        code: false,
        codeBlock: false,
        dropcursor: false,
        gapcursor: false,
        hardBreak: false,
        heading: false,
        horizontalRule: false,
        listItem: false,
        orderedList: false
      }),
      Placeholder.configure({
        placeholder,
        emptyEditorClass: "is-editor-empty"
      }),
      AssetMention
    ],
    immediatelyRender: false,
    editable,
    content: doc,
    editorProps: {
      attributes: {
        class: `prompt-editor__content ${contentClassName}`.trim(),
        "aria-label": ariaLabel ?? placeholder,
        "data-placeholder": placeholder,
        role: "textbox"
      },
      handleKeyDown: (_view, event) => {
        if (!editable) {
          return false;
        }
        if (event.key === "@" && assets.length > 0) {
          event.preventDefault();
          setMentionActiveIndex(0);
          setMentionPanelMode("editor");
          setMentionOpen(true);
          return true;
        }
        if (mentionOpen && assets.length > 0) {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setMentionActiveIndex((current) => (current + 1) % assets.length);
            return true;
          }
          if (event.key === "ArrowUp") {
            event.preventDefault();
            setMentionActiveIndex((current) => (current - 1 + assets.length) % assets.length);
            return true;
          }
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            const targetAsset = assets[mentionActiveIndex] ?? assets[0];
            if (targetAsset) {
              handleInsertAsset(targetAsset);
            }
            return true;
          }
        }
        if (event.key === "Escape") {
          setMentionOpen(false);
          return mentionOpen;
        }
        if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
          event.preventDefault();
          onSubmit?.();
          return true;
        }
        return false;
      }
    },
    onUpdate({ editor: currentEditor }) {
      onDocChange(currentEditor.getJSON() as RichComposerDoc);
    }
  });

  useEffect(() => {
    if (!editor) {
      return;
    }

    const current = JSON.stringify(editor.getJSON());
    const next = JSON.stringify(doc);
    if (current !== next) {
      queueMicrotask(() => {
        if (editor.isDestroyed) {
          return;
        }
        const latest = JSON.stringify(editor.getJSON());
        if (latest !== next) {
          editor.commands.setContent(doc, { emitUpdate: false });
        }
      });
    }
  }, [doc, editor]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    if (editor.isEditable === editable) {
      return;
    }

    queueMicrotask(() => {
      editor.setEditable(editable);
    });
  }, [editable, editor]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    const editorElement = editor.view.dom as HTMLElement;
    editorElement.setAttribute("aria-label", ariaLabel ?? placeholder);
    editorElement.setAttribute("data-placeholder", placeholder);
    editorElement.className = `tiptap ProseMirror prompt-editor__content ${contentClassName}`.trim();

    editorElement.querySelectorAll<HTMLElement>(".is-editor-empty").forEach((node) => {
      node.setAttribute("data-placeholder", placeholder);
    });
  }, [ariaLabel, contentClassName, editor, placeholder, doc]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    if (mentionOpenSignal === mentionOpenSignalRef.current) {
      return;
    }

    mentionOpenSignalRef.current = mentionOpenSignal;
    if (assets.length === 0) {
      return;
    }

    if (blurCloseTimerRef.current !== null) {
      window.clearTimeout(blurCloseTimerRef.current);
      blurCloseTimerRef.current = null;
    }
    setMentionActiveIndex(0);
    setMentionPanelMode(mentionPanelAnchor ? "trigger" : "editor");
    setMentionOpen(true);
    editor.commands.focus();
  }, [assets.length, editor, mentionOpenSignal, mentionPanelAnchor]);

  useEffect(() => () => {
    if (blurCloseTimerRef.current !== null) {
      window.clearTimeout(blurCloseTimerRef.current);
    }
  }, []);

  useEffect(() => {
    if (!mentionOpen) {
      return;
    }

    if (assets.length === 0) {
      setMentionOpen(false);
      return;
    }

    if (mentionActiveIndex >= assets.length) {
      setMentionActiveIndex(0);
    }
  }, [assets.length, mentionActiveIndex, mentionOpen]);

  function handleInsertAsset(asset: ComposerAsset) {
    if (!editor) {
      return;
    }

    editor
      .chain()
      .focus()
      .insertContent([
        {
          type: "assetMention",
          attrs: {
            id: asset.id,
            label: asset.label,
            kind: asset.kind,
            slot: asset.slot,
            previewUrl: asset.previewUrl,
            locked: asset.locked
          }
        },
        {
          type: "text",
          text: " "
        }
      ])
      .run();

    onInsertAsset?.(asset);
    setMentionActiveIndex(0);
    setMentionPanelMode("editor");
    setMentionOpen(false);
  }

  const mentionPanelStyle =
    mentionPanelMode === "trigger" && mentionPanelAnchor && rootRef.current
      ? (() => {
          const rootRect = rootRef.current.getBoundingClientRect();
          const rightOffset = Math.max(rootRect.right - mentionPanelAnchor.right, 0);
          const topOffset = Math.max(mentionPanelAnchor.top - rootRect.top - 6, 0);

          return {
            right: `${rightOffset}px`,
            top: `${topOffset}px`,
            transform: "translateY(-100%)"
          };
        })()
      : undefined;

  return (
    <div ref={rootRef} className="prompt-editor" data-testid="prompt-editor">
      <EditorContent
        editor={editor}
        onFocus={() => {
          if (blurCloseTimerRef.current !== null) {
            window.clearTimeout(blurCloseTimerRef.current);
            blurCloseTimerRef.current = null;
          }
          onFocusChange?.(true);
        }}
        onBlur={() => {
          blurCloseTimerRef.current = window.setTimeout(() => {
            setMentionOpen(false);
            onFocusChange?.(false);
            blurCloseTimerRef.current = null;
          }, 120);
        }}
      />
      {mentionOpen && assets.length > 0 ? (
        <div
          className={`prompt-editor__mention-panel ${
            mentionPanelMode === "trigger" ? "prompt-editor__mention-panel--trigger" : "prompt-editor__mention-panel--left"
          }${mentionPanelMode === "trigger" ? " prompt-editor__mention-panel--compact" : ""}`}
          style={mentionPanelStyle}
          role="listbox"
          aria-label={t("chatbox.mention.candidates")}
        >
          {assets.map((asset, index) => (
            <button
              key={asset.id}
              type="button"
              role="option"
              aria-selected={index === mentionActiveIndex}
              className={`prompt-editor__mention-option${index === mentionActiveIndex ? " is-active" : ""}`}
              onMouseDown={(event) => {
                event.preventDefault();
                handleInsertAsset(asset);
              }}
            >
              <span className="prompt-editor__mention-option-thumb" aria-hidden="true">
                <MediaThumb
                  kind={asset.kind}
                  previewUrl={asset.previewUrl}
                  label={asset.label}
                  mediaClassName="prompt-editor__mention-option-media"
                  iconClassName="prompt-editor__mention-option-icon"
                />
              </span>
              <span className="prompt-editor__mention-option-copy">@{asset.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
