import { expect, test, vi } from "vitest";
import PromptEditor from "./PromptEditor";
import { fireEvent, renderWithPrime, screen, waitFor } from "../../../test/setup";
import type { RichComposerDoc } from "./editorTypes";
import type { ComposerAsset } from "../../../types/app";

const mentionDoc: RichComposerDoc = {
  type: "doc",
  content: [{
    type: "paragraph",
    content: [
      { type: "text", text: "两只小狗打架 " },
      {
        type: "assetMention",
        attrs: {
          id: "asset-image-1",
          label: "图片1",
          kind: "image",
          slot: "image",
          previewUrl: "https://example.com/reference.png"
        }
      }
    ]
  }]
};

const mentionAssets: ComposerAsset[] = [
  {
    id: "asset-image-1",
    label: "图片1",
    kind: "image",
    slot: "image",
    previewUrl: "https://example.com/reference.png"
  }
];

test("renders inline asset mention chips inside the editor", async () => {
  renderWithPrime(<PromptEditor doc={mentionDoc} onDocChange={() => undefined} />);

  expect(screen.getByTestId("prompt-editor")).toBeInTheDocument();
  await waitFor(() => {
    expect(screen.getByTestId("asset-mention-chip")).toBeInTheDocument();
    expect(screen.getByAltText("图片1")).toHaveAttribute("src", "https://example.com/reference.png");
  });
});

test("falls back to icon-only mention chip when preview is missing", async () => {
  const doc: RichComposerDoc = {
    type: "doc",
    content: [{
      type: "paragraph",
      content: [{
        type: "assetMention",
        attrs: {
          id: "asset-audio-1",
          label: "音频1",
          kind: "audio",
          slot: "audio"
        }
      }]
    }]
  };

  renderWithPrime(<PromptEditor doc={doc} onDocChange={() => undefined} />);

  await waitFor(() => {
    expect(document.querySelector(".prompt-editor__mention-icon")).toBeTruthy();
    expect(screen.getByText("@音频1")).toBeInTheDocument();
  });
});

test("opens a left-anchored mention panel when typing @", async () => {
  renderWithPrime(
    <PromptEditor
      doc={{ type: "doc", content: [{ type: "paragraph", content: [] }] }}
      assets={mentionAssets}
      onDocChange={() => undefined}
    />
  );

  const editor = document.querySelector(".prompt-editor__content") as HTMLElement | null;
  if (!editor) {
    throw new Error("editor content not found");
  }

  fireEvent.focus(editor);
  fireEvent.keyDown(editor, { key: "@", code: "Digit2", shiftKey: true });

  await waitFor(() => {
    expect(screen.getByRole("listbox", { name: "附件引用候选" })).toHaveClass("prompt-editor__mention-panel--left");
  });
});

test("inserts an inline mention chip after selecting a suggestion item", async () => {
  const onDocChange = vi.fn();

  renderWithPrime(
    <PromptEditor
      doc={{ type: "doc", content: [{ type: "paragraph", content: [] }] }}
      assets={mentionAssets}
      onDocChange={onDocChange}
    />
  );

  const editor = document.querySelector(".prompt-editor__content") as HTMLElement | null;
  if (!editor) {
    throw new Error("editor content not found");
  }

  fireEvent.focus(editor);
  fireEvent.keyDown(editor, { key: "@", code: "Digit2", shiftKey: true });
  fireEvent.mouseDown(await screen.findByRole("option", { name: "@图片1" }));

  await waitFor(() => {
    expect(screen.getAllByTestId("asset-mention-chip").length).toBeGreaterThan(0);
  });

  expect(onDocChange).toHaveBeenCalled();
});

test("updates the rendered empty placeholder when the placeholder prop changes", async () => {
  const emptyDoc: RichComposerDoc = { type: "doc", content: [{ type: "paragraph", content: [] }] };
  const { rerender } = renderWithPrime(
    <PromptEditor
      doc={emptyDoc}
      placeholder="（暂不支持输入真人人脸）使用@可快速引用上传的文件"
      onDocChange={() => undefined}
    />
  );

  await waitFor(() => {
    expect(document.querySelector(".prompt-editor__content .is-editor-empty")).toHaveAttribute(
      "data-placeholder",
      "（暂不支持输入真人人脸）使用@可快速引用上传的文件"
    );
  });

  rerender(
    <PromptEditor
      doc={emptyDoc}
      placeholder="Human faces are not supported. Use @ to insert uploaded assets quickly."
      onDocChange={() => undefined}
    />
  );

  await waitFor(() => {
    expect(document.querySelector(".prompt-editor__content .is-editor-empty")).toHaveAttribute(
      "data-placeholder",
      "Human faces are not supported. Use @ to insert uploaded assets quickly."
    );
  });
});
