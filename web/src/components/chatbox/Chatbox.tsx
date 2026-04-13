import { useState, type CSSProperties, type MouseEvent } from "react";
import { useI18n } from "../../i18n/provider";
import type { AssetKind, AssetSlot, ComposerAsset, GenerationMode, GenerationOperation, GenerationParams } from "../../types/app";
import type { ModeCapability } from "../../lib/modelCapabilities";
import ControlRail from "./ControlRail";
import ModeUploadSlots, { UploadedAssetStrip } from "./ModeUploadSlots";
import PromptEditor from "./editor/PromptEditor";
import type { RichComposerDoc } from "./editor/editorTypes";
import { deserializePrompt } from "./editor/deserializePrompt";
import { serializePrompt } from "./editor/serializePrompt";

type ChatboxProps = {
  disabled: boolean;
  condensed?: boolean;
  operation: GenerationOperation;
  baseVideoAsset: ComposerAsset | null;
  extendSeconds: number;
  extendSecondsMin: number;
  extendSecondsMax: number;
  mode: GenerationMode;
  modeCapability: ModeCapability;
  params: GenerationParams;
  prompt: string;
  editorDoc?: RichComposerDoc;
  uploadedAssets: ComposerAsset[];
  referenceableAssets?: ComposerAsset[];
  mentionedAssetIDs: string[];
  tokenEstimate: number;
  priceEstimate: string;
  seedError?: string;
  onModeChange: (mode: GenerationMode) => void;
  onPromptChange: (value: string) => void;
  onEditorDocChange?: (doc: RichComposerDoc) => void;
  onMentionAsset: (id: string) => void;
  onUpload: (slot: AssetSlot, kind: AssetKind, files: File[]) => void;
  onRemoveAsset: (id: string) => void;
  onSubmit: () => void;
  onOperationReset: () => void;
  onExtendSecondsChange: (value: number) => void;
  onOpenParameters: () => void;
  onToggleAudio: () => void;
  onClearAll?: () => void;
};

export default function Chatbox({
  disabled,
  condensed = false,
  operation,
  baseVideoAsset,
  extendSeconds,
  extendSecondsMin,
  extendSecondsMax,
  mode,
  modeCapability,
  params,
  prompt,
  editorDoc,
  uploadedAssets,
  referenceableAssets,
  mentionedAssetIDs,
  tokenEstimate,
  priceEstimate,
  seedError = "",
  onModeChange,
  onPromptChange,
  onEditorDocChange = () => undefined,
  onMentionAsset,
  onUpload,
  onRemoveAsset,
  onSubmit,
  onOperationReset,
  onExtendSecondsChange,
  onOpenParameters,
  onToggleAudio,
  onClearAll
}: ChatboxProps) {
  const { locale, t } = useI18n();
  const [inputFocused, setInputFocused] = useState(false);
  const [mentionOpenSignal, setMentionOpenSignal] = useState(0);
  const [mentionPanelAnchor, setMentionPanelAnchor] = useState<{ top: number; right: number; bottom: number; left: number } | null>(null);
  const resolvedReferenceableAssets = referenceableAssets ?? (baseVideoAsset ? [baseVideoAsset, ...uploadedAssets] : uploadedAssets);
  const resolvedEditorDoc = editorDoc ?? deserializePrompt(prompt, resolvedReferenceableAssets);
  const referenceAssetCount = (modeCapability.assetLimits.image ?? 0) + (modeCapability.assetLimits.video ?? 0) + (modeCapability.assetLimits.audio ?? 0);
  const visibleUploadSlotCount = Object.values(modeCapability.assetLimits).filter((limit) => (limit ?? 0) > 0).length;
  const supportsReferenceAssets = mode === "reference" && referenceAssetCount > 0;
  const countLabel = locale === "en"
    ? t(params.count === 1 ? "chatbox.summary.item.one" : "chatbox.summary.item.other", undefined, { count: params.count })
    : t("chatbox.summary.item.other", undefined, { count: params.count });
  const summaryText = locale === "en"
    ? t("chatbox.summary", undefined, { ratio: params.ratio, resolution: params.resolution, duration: params.duration, countLabel })
    : t("chatbox.summary", undefined, { ratio: params.ratio, resolution: params.resolution, duration: params.duration, count: params.count });
  const placeholderText =
    mode === "frame"
      ? t("chatbox.placeholder.frame")
      : supportsReferenceAssets
        ? t("chatbox.placeholder.reference")
        : t("chatbox.placeholder.text");
  const canSubmit = !disabled && !seedError && Boolean(prompt.trim());
  const showMentionTrigger = resolvedReferenceableAssets.length > 0;
  const showClearAll = Boolean(prompt.trim() || uploadedAssets.length > 0 || baseVideoAsset || operation !== "generate");
  const operationTag = operation === "edit" ? t("chatbox.operation.edit") : operation === "extend" ? t("chatbox.operation.extend") : "";
  const hasStickyComposerContent = prompt.trim().length > 0 || uploadedAssets.length > 0 || Boolean(baseVideoAsset) || operation !== "generate";
  const isCondensed = condensed && mode !== "frame" && !hasStickyComposerContent && !inputFocused;
  const isRoomyReference = mode === "reference";
  const hasVisibleAssets = uploadedAssets.length > 0 || Boolean(baseVideoAsset);
  const extendFillPercent =
    extendSecondsMax > extendSecondsMin
      ? ((extendSeconds - extendSecondsMin) / (extendSecondsMax - extendSecondsMin)) * 100
      : 100;

  function openMentionPanel(event?: MouseEvent<HTMLButtonElement>) {
    if (resolvedReferenceableAssets.length === 0 || disabled) {
      return;
    }
    const nextAnchor = event
      ? {
          top: event.currentTarget.getBoundingClientRect().top,
          right: event.currentTarget.getBoundingClientRect().right,
          bottom: event.currentTarget.getBoundingClientRect().bottom,
          left: event.currentTarget.getBoundingClientRect().left
        }
      : null;
    setInputFocused(true);
    setMentionPanelAnchor(nextAnchor);
    setMentionOpenSignal((current) => current + 1);
  }

  function handleClearAll() {
    onClearAll?.();
  }

  return (
    <section
      className={`chatbox-shell chatbox-shell--a2 chatbox-shell--type-unified chatbox-shell--typography-refined${
        mode === "frame" ? " chatbox-shell--frame" : ""
      }${
        isCondensed ? " is-condensed" : ""
      }`}
    >
      <div
        className={`chatbox-shell__surface${isCondensed ? " chatbox-shell__surface--condensed-wide" : ""}${
          isRoomyReference ? " chatbox-shell__surface--prompt-roomy" : ""
        }`}
      >
        <div className="chatbox-shell__body">
          <div className="chatbox-shell__editor chatbox-shell__composer-layout">
            <div className="chatbox-shell__editor-copy">
              {visibleUploadSlotCount > 0 ? (
                <div
                  className={`chatbox-shell__upload-region chatbox-shell__upload-region--${mode} chatbox-shell__upload-embed chatbox-shell__upload-embed--compact${
                    isCondensed ? " chatbox-shell__upload-embed--condensed-wide" : ""
                  }`}
                >
                  <div className="chatbox-shell__upload-shell chatbox-shell__upload-shell--embedded chatbox-shell__upload-shell--strip chatbox-shell__upload-shell--a2">
                    <ModeUploadSlots
                      mode={mode}
                      assetLimits={modeCapability.assetLimits}
                      uploadedAssets={uploadedAssets}
                      baseVideoAsset={baseVideoAsset}
                      disabled={disabled}
                      onUpload={onUpload}
                      onRemoveAsset={onRemoveAsset}
                    />
                  </div>
                </div>
              ) : null}
              {hasVisibleAssets ? (
                <div className="chatbox-shell__asset-region">
                  <UploadedAssetStrip assets={resolvedReferenceableAssets} mode={mode} onRemoveAsset={onRemoveAsset} />
                </div>
              ) : null}
              {operation !== "generate" ? (
                <div className="chatbox-shell__operation-strip">
                      <span className="chatbox-shell__operation-tag">{operationTag}</span>
                      {operation === "extend" ? (
                        <div className="chatbox-shell__operation-slider">
                      <span className="chatbox-shell__operation-label">{t("chatbox.operation.extendSeconds")}</span>
                      <div className="chatbox-shell__operation-range-shell">
                        <input
                          aria-label={t("chatbox.operation.extendSeconds")}
                          aria-valuemin={extendSecondsMin}
                          aria-valuemax={extendSecondsMax}
                          aria-valuenow={extendSeconds}
                          type="range"
                          min={extendSecondsMin}
                          max={extendSecondsMax}
                          step={1}
                          value={extendSeconds}
                          className="chatbox-shell__operation-range chatbox-shell__operation-range-control"
                          style={{ "--slider-fill-percent": `${extendFillPercent}%` } as CSSProperties}
                          onChange={(event) => onExtendSecondsChange(Number(event.target.value))}
                        />
                        <span className="chatbox-shell__operation-value chatbox-shell__operation-range-value">{extendSeconds}s</span>
                      </div>
                    </div>
                  ) : null}
                  <button type="button" className="chatbox-shell__operation-reset" onClick={onOperationReset}>
                    {t("chatbox.operation.exit")}
                  </button>
                </div>
              ) : null}
            </div>
            <div className={`chatbox-shell__input-stage${prompt.trim() ? " is-filled" : ""}`}>
              <div className={`chatbox-shell__input-frame chatbox-shell__input-frame--stable-locale chatbox-shell__input-frame--unified chatbox-shell__input-frame--a2${mode === "frame" ? " chatbox-shell__input-frame--frame" : ""}`}>
                <div
                  className={`chatbox-shell__input-body${isCondensed ? " chatbox-shell__input-body--condensed-aligned" : ""}${
                    isRoomyReference ? " chatbox-shell__input-body--prompt-roomy" : ""
                  }`}
                >
                  <PromptEditor
                    key={`prompt-editor-${mode}-${locale}-${supportsReferenceAssets ? "reference" : "plain"}`}
                    doc={resolvedEditorDoc}
                    assets={resolvedReferenceableAssets}
                    placeholder={placeholderText}
                    ariaLabel={placeholderText}
                    contentClassName={`chatbox-shell__input chatbox-shell__input-refined chatbox-shell__input--longform${
                      mode === "frame" ? " chatbox-shell__input--frame chatbox-shell__input--frame-longform" : ""
                    }${
                      isRoomyReference ? " chatbox-shell__input--reference-roomy" : ""
                    }`}
                    editable={!disabled}
                    mentionOpenSignal={mentionOpenSignal}
                    mentionPanelAnchor={mentionPanelAnchor}
                    onDocChange={(nextDoc) => {
                      onEditorDocChange(nextDoc);
                      onPromptChange(serializePrompt(nextDoc));
                    }}
                    onInsertAsset={(asset) => onMentionAsset(asset.id)}
                    onFocusChange={setInputFocused}
                    onSubmit={() => {
                      if (canSubmit) {
                        onSubmit();
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="chatbox-shell__toolbar-region">
          <ControlRail
            condensed={isCondensed}
            mode={mode}
            summaryText={summaryText}
            audioEnabled={params.generateAudio}
            priceEstimate={priceEstimate}
            disabled={!canSubmit}
            showMentionTrigger={showMentionTrigger}
            showClearAll={showClearAll}
            onModeChange={onModeChange}
            onOpenParameters={onOpenParameters}
            onToggleAudio={onToggleAudio}
            onMentionTrigger={openMentionPanel}
            onClearAll={handleClearAll}
            onSubmit={onSubmit}
          />
        </div>
      </div>
    </section>
  );
}
