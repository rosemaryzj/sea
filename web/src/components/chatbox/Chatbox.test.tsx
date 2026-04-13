import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";

import userEvent from "@testing-library/user-event";
import Chatbox from "./Chatbox";
import { renderWithPrime } from "../../test/setup";
import { FALLBACK_MODEL_CAPABILITIES } from "../../lib/modelCapabilities";
import { useI18n } from "../../i18n/provider";

const baseProps = {
  disabled: false,
  operation: "generate" as const,
  baseVideoAsset: null,
  extendSeconds: 4,
  extendSecondsMin: 4,
  extendSecondsMax: 15,
  mode: "reference" as const,
  modeCapability: FALLBACK_MODEL_CAPABILITIES["Doubao-Seedance-2.0"].modes.reference,
  params: { mode: "reference" as const, ratio: "16:9" as const, resolution: "720p" as const, duration: 5 as const, count: 1 as const, generateAudio: true, seed: "" },
  prompt: "",
  tokenEstimate: 340,
  priceEstimate: "¥0.046 / 千 Tokens",
  uploadedAssets: [],
  mentionedAssetIDs: [],
  onModeChange: () => undefined,
  onPromptChange: () => undefined,
  onMentionAsset: () => undefined,
  onUpload: () => undefined,
  onRemoveAsset: () => undefined,
  onSubmit: () => undefined,
  onOperationReset: () => undefined,
  onExtendSecondsChange: () => undefined,
  onOpenParameters: () => undefined,
  onToggleAudio: () => undefined,
  condensed: false
};

function getPromptTextbox(name: RegExp) {
  return screen.getByRole("textbox", { name });
}

function ChatboxLocaleHarness() {
  const { setLocale } = useI18n();

  return (
    <>
      <button type="button" onClick={() => setLocale("en")}>
        Switch to EN
      </button>
      <button type="button" onClick={() => setLocale("zh")}>
        Switch to ZH
      </button>
      <Chatbox {...baseProps} priceEstimate="¥0.046 / k Tokens" />
    </>
  );
}

test("renders reference mode with unified upload entry", () => {
  renderWithPrime(<Chatbox {...baseProps} />);

  expect(document.querySelector(".chatbox-shell")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__composer-layout")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__upload-region")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__upload-region--reference")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__toolbar-region")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell--a2")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell--type-unified")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell--typography-refined")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__surface--prompt-roomy")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__body")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__editor")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__editor-copy")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__upload-embed")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__upload-embed--compact")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__upload-shell--embedded")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__upload-shell--strip")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__upload-shell--a2")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input-stage")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input-frame")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input-frame--stable-locale")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input-frame--unified")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input-frame--a2")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input-body--prompt-roomy")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input-body")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input-refined")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input--reference-roomy")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__mode-shell")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail--a2")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__actions")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__pill-group")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__summary-copy")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__audio-indicator")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__tail")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__submit-wrap")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__submit-ring")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__mode-group")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__token-pill")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__token-copy")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail--official")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__toolbar-row")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__mode-trigger")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__mode-trigger.chatbox-rail__feedback-steady")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__summary-pill")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__summary-pill.chatbox-rail__feedback-steady")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__audio-pill")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__audio-pill.chatbox-rail__feedback-steady")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__utility-group")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__price-copy")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__send-button")).toBeTruthy();
  expect(screen.getByText("16:9 · 720p · 5秒 · 1条")).toBeInTheDocument();
  expect(screen.getByText("模型单价")).toBeInTheDocument();
  expect(screen.getByText("¥0.046 / 千 Tokens")).toBeInTheDocument();
  expect(screen.queryByText("340 Tokens")).not.toBeInTheDocument();
  expect(screen.getByText("图片/视频/音频")).toBeInTheDocument();
  expect(document.querySelectorAll(".chatbox-upload__slot-size-reference")).toHaveLength(1);
  expect(document.querySelector(".chatbox-upload--reference-official")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__entry-row")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__slot--official-reference")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__slot--unified")).toBeTruthy();
  expect(document.querySelectorAll(".chatbox-upload__slot-surface--soft").length).toBeGreaterThan(0);
  expect(document.querySelector(".chatbox-upload__slot-compact")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__slot-surface")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__slot-accent")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__badge-ring")).toBeTruthy();
  expect(screen.queryByText("静态参考")).not.toBeInTheDocument();
  expect(screen.queryByText("动作参考")).not.toBeInTheDocument();
  expect(screen.queryByText("音色节奏")).not.toBeInTheDocument();
  expect(screen.queryByText("最多9张")).not.toBeInTheDocument();
  expect(screen.queryByText("最多3段")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "生成" })).toBeInTheDocument();
  expect(getPromptTextbox(/使用@可快速引用上传的文件/i)).toBeInTheDocument();
  expect(document.querySelector(".chatbox-shell__input--longform")).toBeTruthy();
  expect(screen.queryByText("创作输入")).not.toBeInTheDocument();
  expect(document.querySelector(".chatbox-shell__top-row")).toBeFalsy();
  expect(document.querySelector(".chatbox-shell__input-stage-collapsible")).toBeFalsy();
  expect(document.querySelector(".chatbox-shell__input-glow")).toBeFalsy();
});

test("renders chatbox copy in english when locale is set to en", () => {
  window.localStorage.setItem("seedance.locale", "en");

  renderWithPrime(<Chatbox {...baseProps} priceEstimate="¥0.046 / k Tokens" />);

  expect(screen.getByText("16:9 · 720p · 5s · 1 item")).toBeInTheDocument();
  expect(screen.getByText("Model price")).toBeInTheDocument();
  expect(screen.getByText("Images / Videos / Audio")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Generate" })).toBeInTheDocument();
  expect(getPromptTextbox(/Use @ to insert uploaded assets quickly/i)).toBeInTheDocument();
});

test("updates the reference placeholder when locale changes after mount", async () => {
  const user = userEvent.setup();

  renderWithPrime(<ChatboxLocaleHarness />);

  const textbox = getPromptTextbox(/使用@可快速引用上传的文件/i);
  expect(textbox).toHaveAttribute("data-placeholder", expect.stringContaining("使用@可快速引用上传的文件"));

  await user.click(screen.getByRole("button", { name: "Switch to EN" }));

  expect(getPromptTextbox(/Use @ to insert uploaded assets quickly/i)).toBeInTheDocument();
  expect(screen.getByRole("textbox")).toHaveAttribute("data-placeholder", expect.stringContaining("Use @ to insert uploaded assets quickly"));
  expect(document.querySelector(".chatbox-shell__input-frame--stable-locale")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail__mode-trigger.chatbox-rail__feedback-steady")).toBeTruthy();
});

test("updates the reference placeholder back to chinese when locale switches from english to chinese", async () => {
  const user = userEvent.setup();

  renderWithPrime(<ChatboxLocaleHarness />);

  await user.click(screen.getByRole("button", { name: "Switch to EN" }));
  expect(getPromptTextbox(/Use @ to insert uploaded assets quickly/i)).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Switch to ZH" }));

  expect(getPromptTextbox(/使用@可快速引用上传的文件/i)).toBeInTheDocument();
  expect(screen.getByRole("textbox")).toHaveAttribute("data-placeholder", expect.stringContaining("使用@可快速引用上传的文件"));
});

test("hides the dedicated @ trigger when there are no uploaded assets", () => {
  renderWithPrime(<Chatbox {...baseProps} />);

  expect(screen.queryByRole("button", { name: "@" })).not.toBeInTheDocument();
});

test("shows the dedicated @ trigger when insertable assets exist", () => {
  renderWithPrime(
    <Chatbox
      {...baseProps}
      uploadedAssets={[
        { id: "asset-image-1", slot: "image", kind: "image", file: new File(["x"], "a.png", { type: "image/png" }), label: "图片1" }
      ]}
    />
  );

  expect(screen.getByRole("button", { name: "@" })).toBeInTheDocument();
});

test("opens the mention panel from the dedicated @ trigger", async () => {
  const user = userEvent.setup();

  renderWithPrime(
    <Chatbox
      {...baseProps}
      uploadedAssets={[
        { id: "asset-image-1", slot: "image", kind: "image", file: new File(["x"], "a.png", { type: "image/png" }), label: "图片1" }
      ]}
    />
  );

  const trigger = screen.getByRole("button", { name: "@" });
  vi.spyOn(trigger, "getBoundingClientRect").mockReturnValue({
    x: 392,
    y: 300,
    width: 28,
    height: 28,
    top: 300,
    left: 392,
    right: 420,
    bottom: 328,
    toJSON: () => ({})
  } as DOMRect);
  const promptEditor = screen.getByTestId("prompt-editor");
  vi.spyOn(promptEditor, "getBoundingClientRect").mockReturnValue({
    x: 40,
    y: 96,
    width: 1040,
    height: 92,
    top: 96,
    left: 40,
    right: 1080,
    bottom: 188,
    toJSON: () => ({})
  } as DOMRect);

  await user.click(trigger);

  const panel = screen.getByRole("listbox", { name: "附件引用候选" });
  expect(panel).toHaveClass("prompt-editor__mention-panel--trigger");
  expect(panel).toHaveClass("prompt-editor__mention-panel--compact");
  expect(panel).toHaveStyle({
    right: "660px",
    top: "198px",
    transform: "translateY(-100%)"
  });
});

test("keeps the mention panel open when clicking @ after the editor was focused", async () => {
  vi.useFakeTimers();

  renderWithPrime(
    <Chatbox
      {...baseProps}
      uploadedAssets={[
        { id: "asset-image-1", slot: "image", kind: "image", file: new File(["x"], "a.png", { type: "image/png" }), label: "图片1" }
      ]}
    />
  );

  const editor = screen.getByRole("textbox", { name: /使用@可快速引用上传的文件/i });
  fireEvent.focus(editor);
  fireEvent.blur(editor);
  fireEvent.click(screen.getByRole("button", { name: "@" }));
  await vi.advanceTimersByTimeAsync(180);

  expect(screen.getByRole("listbox", { name: "附件引用候选" })).toBeInTheDocument();

  vi.useRealTimers();
});

test("renders uploaded image preview inside the mention panel", async () => {
  const user = userEvent.setup();

  renderWithPrime(
    <Chatbox
      {...baseProps}
      uploadedAssets={[
        {
          id: "asset-image-1",
          slot: "image",
          kind: "image",
          file: new File(["x"], "a.png", { type: "image/png" }),
          label: "图片1",
          previewUrl: "https://example.com/reference.png"
        }
      ]}
    />
  );

  await user.click(screen.getByRole("button", { name: "@" }));

  const mentionPanel = screen.getByRole("listbox", { name: "附件引用候选" });
  const preview = mentionPanel.querySelector('img[alt="图片1"]');

  expect(preview).toHaveAttribute("src", "https://example.com/reference.png");
});

test("keeps the dedicated @ trigger visible after an uploaded asset is already mentioned", async () => {
  const user = userEvent.setup();

  renderWithPrime(
    <Chatbox
      {...baseProps}
      prompt="@图片1 主体描述"
      uploadedAssets={[
        { id: "asset-image-1", slot: "image", kind: "image", file: new File(["x"], "a.png", { type: "image/png" }), label: "图片1" }
      ]}
      mentionedAssetIDs={["asset-image-1"]}
    />
  );

  expect(screen.getByRole("button", { name: "@" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "@" }));

  expect(screen.getByRole("listbox", { name: "附件引用候选" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: /@图片1/i })).toBeInTheDocument();
});

test("renders clear-all copy in english when locale is set to en", () => {
  window.localStorage.setItem("seedance.locale", "en");

  renderWithPrime(
    <Chatbox
      {...baseProps}
      priceEstimate="¥0.046 / k Tokens"
      prompt="Prompt body"
      uploadedAssets={[
        { id: "asset-image-1", slot: "image", kind: "image", file: new File(["x"], "a.png", { type: "image/png" }), label: "图片1" }
      ]}
    />
  );

  expect(screen.getByRole("button", { name: "Clear all" })).toBeInTheDocument();
});

test("renders a condensed composer shell when requested and empty", () => {
  renderWithPrime(<Chatbox {...baseProps} condensed />);

  expect(document.querySelector(".chatbox-shell.is-condensed")).toBeTruthy();
  expect(document.querySelector(".chatbox-rail.is-condensed")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__surface.chatbox-shell__surface--condensed-wide")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__upload-embed.chatbox-shell__upload-embed--condensed-wide")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__slot--unified.chatbox-upload__slot--condensed-wide")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__label.chatbox-upload__label--condensed-tight")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__slot-surface.chatbox-upload__slot-surface--condensed-balanced")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input-body.chatbox-shell__input-body--condensed-aligned")).toBeTruthy();
});

test("expands back to full composer when the textarea receives focus", async () => {
  const user = userEvent.setup();
  renderWithPrime(<Chatbox {...baseProps} condensed />);

  expect(document.querySelector(".chatbox-shell.is-condensed")).toBeTruthy();

  await user.click(getPromptTextbox(/使用@可快速引用上传的文件/i));

  expect(document.querySelector(".chatbox-shell.is-condensed")).toBeFalsy();
});

test("stays expanded when prompt content already exists even if condensed is requested", () => {
  renderWithPrime(<Chatbox {...baseProps} condensed prompt="已有提示词" />);

  expect(document.querySelector(".chatbox-shell.is-condensed")).toBeFalsy();
});

test("renders uploaded assets as cards", () => {
  renderWithPrime(
    <Chatbox
      {...baseProps}
      uploadedAssets={[
        { id: "asset-1", slot: "image", kind: "image", file: new File(["x"], "a.png", { type: "image/png" }), label: "图片1" }
      ]}
    />
  );

  expect(document.querySelector(".chatbox-shell__asset-region")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__asset-region .chatbox-upload__asset-strip")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__asset-card")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__asset-name")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__slot-surface.is-filled")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__slot-accent.is-filled")).toBeTruthy();
  expect(screen.getAllByText("图片1").length).toBeGreaterThan(0);
  expect(screen.getByText("1 个文件")).toBeInTheDocument();
});

test("editor keeps raw prompt text when uploaded assets include image and video", () => {
  renderWithPrime(
    <Chatbox
      {...baseProps}
      prompt="主体描述"
      uploadedAssets={[
        { id: "asset-image-1", slot: "image", kind: "image", file: new File(["x"], "a.png", { type: "image/png" }), label: "图片1" },
        { id: "asset-video-1", slot: "video", kind: "video", file: new File(["x"], "a.mp4", { type: "video/mp4" }), label: "视频1" }
      ]}
    />
  );

  expect(getPromptTextbox(/使用@可快速引用上传的文件/i)).toHaveTextContent("主体描述");
});

test("renders disabled upload tiles with a disabled state hook", () => {
  renderWithPrime(<Chatbox {...baseProps} disabled />);

  expect(document.querySelector(".chatbox-upload__slot-surface.is-disabled")).toBeTruthy();
});

test("passes a stable selected file payload to the upload handler", async () => {
  const user = userEvent.setup();
  let receivedFiles: File[] = [];

  const { container } = renderWithPrime(
    <Chatbox
      {...baseProps}
      onUpload={(_slot, _kind, files) => {
        receivedFiles = files;
      }}
    />
  );

  const input = container.querySelector('.chatbox-upload--reference input[type="file"]') as HTMLInputElement | null;
  if (!input) {
    throw new Error("upload input not found");
  }

  await user.upload(input, new File(["img"], "demo.png", { type: "image/png" }));

  expect(receivedFiles).toHaveLength(1);
  expect(receivedFiles[0]?.name).toBe("demo.png");
});

test("renders frame mode with first frame, connector, and last frame slots", () => {
  const { container } = renderWithPrime(
    <Chatbox
      {...baseProps}
      mode="frame"
      modeCapability={FALLBACK_MODEL_CAPABILITIES["Doubao-Seedance-2.0"].modes.frame}
      params={{ ...baseProps.params, mode: "frame", ratio: "16:9", resolution: "720p", duration: 5, count: 1 }}
    />
  );

  expect(document.querySelector(".chatbox-shell--frame")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__upload-region--frame")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload--frame-official")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__frame-row")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input-frame--frame")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__input--frame")).toBeTruthy();
  expect(screen.getByText("首帧")).toBeInTheDocument();
  expect(screen.getByText("尾帧")).toBeInTheDocument();
  expect(document.querySelector(".chatbox-upload--frame-tight")).toBeTruthy();
  expect(container.querySelectorAll(".chatbox-upload--frame .chatbox-upload__slot--frame")).toHaveLength(0);
  expect(container.querySelectorAll(".chatbox-upload--frame .chatbox-upload__slot-size-reference")).toHaveLength(2);
  expect(container.querySelectorAll(".chatbox-upload--frame .chatbox-upload__slot-compact")).toHaveLength(2);
  expect(document.querySelector(".chatbox-upload__slot-surface")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__connector")).toBeTruthy();
  expect(document.querySelector(".chatbox-upload__connector--compact")).toBeTruthy();
  expect(container.querySelectorAll(".chatbox-upload__slot--official-frame")).toHaveLength(2);
  const frameChildren = Array.from(container.querySelector(".chatbox-upload__frame-row")?.children ?? []);
  expect(frameChildren).toHaveLength(3);
  expect(frameChildren[1]?.className).toContain("chatbox-upload__connector");
  expect(getPromptTextbox(/结合图片输入创意描述/i)).toBeInTheDocument();
  expect(document.querySelector(".chatbox-shell__input--frame-longform")).toBeTruthy();
  expect(screen.queryByText("上传首帧和尾帧后，补充动作和镜头描述即可生成过渡段。")).not.toBeInTheDocument();
});

test("uses capability-derived bounds for the extend slider", () => {
  renderWithPrime(
    <Chatbox
      {...baseProps}
      operation="extend"
      extendSeconds={6}
      extendSecondsMin={6}
      extendSecondsMax={8}
      modeCapability={{
        ...baseProps.modeCapability,
        supportedDurations: [6, 7, 8],
        defaultDuration: 7
      }}
    />
  );

  expect(screen.getByText("延长秒数")).toBeInTheDocument();
  expect(screen.getByText("6s")).toBeInTheDocument();
  expect(document.querySelector(".chatbox-shell__operation-range-shell")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__operation-range-control")).toBeTruthy();
  expect(document.querySelector(".chatbox-shell__operation-range-value")).toBeTruthy();
  expect(screen.getByRole("slider")).toHaveAttribute("aria-valuemin", "6");
  expect(screen.getByRole("slider")).toHaveAttribute("aria-valuemax", "8");
});

test("does not collapse into the condensed reference composer when frame mode is active", () => {
  const { container } = renderWithPrime(
    <Chatbox
      {...baseProps}
      condensed
      mode="frame"
      modeCapability={FALLBACK_MODEL_CAPABILITIES["Doubao-Seedance-2.0"].modes.frame}
      params={{ ...baseProps.params, mode: "frame", ratio: "16:9", resolution: "720p", duration: 5, count: 1 }}
    />
  );

  expect(document.querySelector(".chatbox-shell.is-condensed")).toBeFalsy();
  expect(document.querySelector(".chatbox-shell--frame")).toBeTruthy();
  expect(screen.getByText("首帧")).toBeInTheDocument();
  expect(screen.getByText("尾帧")).toBeInTheDocument();
  expect(container.querySelectorAll(".chatbox-upload--frame .chatbox-upload__slot-size-reference")).toHaveLength(2);
  expect(container.querySelectorAll(".chatbox-upload--frame .chatbox-upload__slot-compact")).toHaveLength(2);
});

test("submits on enter and keeps shift-enter for newline", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();

  renderWithPrime(<Chatbox {...baseProps} prompt="测试提示词" onSubmit={onSubmit} />);

  const input = getPromptTextbox(/使用@可快速引用上传的文件/i);
  await user.click(input);
  await user.keyboard("{Enter}");
  expect(onSubmit).toHaveBeenCalledTimes(1);

  await user.keyboard("{Shift>}{Enter}{/Shift}");
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

test("does not submit on enter while IME composition is active", async () => {
  const onSubmit = vi.fn();
  renderWithPrime(<Chatbox {...baseProps} prompt="测试提示词" onSubmit={onSubmit} />);

  const input = getPromptTextbox(/使用@可快速引用上传的文件/i);
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });

  expect(onSubmit).toHaveBeenCalledTimes(0);
});

test("submit is disabled when seedError is present", () => {
  renderWithPrime(
    <Chatbox
      {...baseProps}
      prompt="主体描述"
      seedError="Seed must be a base-10 integer between 1 and 2147483647."
    />
  );

  expect(screen.getByRole("button", { name: "生成" })).toBeDisabled();
});

test("typing @ opens mention panel and inserts selected asset mention", async () => {
  const user = userEvent.setup();
  const assets = [{ id: "asset-image-1", slot: "image" as const, kind: "image" as const, file: new File(["x"], "a.png", { type: "image/png" }), label: "图片1" }];
  const onMentionAsset = vi.fn();

  function Harness() {
    const [promptBody, setPromptBody] = useState("主体描述 ");
    return <Chatbox {...baseProps} prompt={promptBody} uploadedAssets={assets} onPromptChange={setPromptBody} onMentionAsset={onMentionAsset} />;
  }

  renderWithPrime(<Harness />);

  const input = getPromptTextbox(/使用@可快速引用上传的文件/i);
  await user.click(input);
  await user.type(input, "@");
  expect(screen.getByRole("listbox", { name: "附件引用候选" })).toBeInTheDocument();
  await user.click(screen.getByRole("option", { name: "@图片1" }));

  expect(input).toHaveTextContent("主体描述 @图片1");
  expect(onMentionAsset).toHaveBeenCalledWith("asset-image-1");
});

test("renders inline mentioned assets with thumbnail chips", async () => {
  renderWithPrime(
    <Chatbox
      {...baseProps}
      prompt="@图片1 参考生成"
      mentionedAssetIDs={["asset-image-1"]}
      uploadedAssets={[
        {
          id: "asset-image-1",
          slot: "image",
          kind: "image",
          label: "图片1",
          previewUrl: "https://example.com/image-1.png"
        }
      ]}
    />
  );

  expect(await screen.findByTestId("asset-mention-chip")).toBeInTheDocument();
  expect(document.querySelector(".prompt-editor__mention-thumb img")).toBeTruthy();
});

test("renders inline mentioned video assets with a video preview", async () => {
  const { container } = renderWithPrime(
    <Chatbox
      {...baseProps}
      prompt="@视频1 参考生成"
      mentionedAssetIDs={["asset-video-1"]}
      uploadedAssets={[
        {
          id: "asset-video-1",
          slot: "video",
          kind: "video",
          label: "视频1",
          previewUrl: "https://example.com/video-1.mp4"
        }
      ]}
    />
  );

  await waitFor(() => {
    expect(screen.getByTestId("asset-mention-chip")).toBeInTheDocument();
  });
  expect(container.querySelector(".prompt-editor__mention-thumb video")).toBeTruthy();
});

test("backspace can be dispatched on the prompt editor with inline mentions", async () => {
  const user = userEvent.setup();

  renderWithPrime(
    <Chatbox
      {...baseProps}
      prompt="主体描述 @图片1"
      mentionedAssetIDs={["asset-image-1"]}
      uploadedAssets={[{ id: "asset-image-1", slot: "image", kind: "image", label: "图片1" }]}
    />
  );

  const input = getPromptTextbox(/使用@可快速引用上传的文件/i);
  await user.click(input);
  fireEvent.keyDown(input, { key: "Backspace" });

  expect(input).toBeInTheDocument();
});
