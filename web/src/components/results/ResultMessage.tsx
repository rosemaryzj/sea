import { memo } from "react";
import { Button } from "primereact/button";
import { useI18n } from "../../i18n/provider";
import { sanitizeTaskFailureMessage } from "../../lib/errorCopy";
import type { TaskItem } from "../../types/app";
import ResultVideoPlayer from "./ResultVideoPlayer";

type ResultMessageProps = {
  task: TaskItem;
  onEdit: (task: TaskItem) => void;
  onEditVideo?: (task: TaskItem) => void;
  onExtendVideo?: (task: TaskItem) => void;
  onRegenerate: (task: TaskItem) => void;
  onReuseLastFrame?: (task: TaskItem) => void;
  onRefresh?: (task: TaskItem) => void;
  onPersist?: (task: TaskItem) => void;
  onDownload?: (task: TaskItem) => void;
  onDelete?: (task: TaskItem) => void;
  refreshPending?: boolean;
  persistPending?: boolean;
  persistJustFinished?: boolean;
  deletePending?: boolean;
  sequenceLabel?: string;
};

function prettifyFailureMessage(message: string, locale: "zh" | "en", videoPrivacyMessage: string): string {
  const sanitized = sanitizeTaskFailureMessage(message, locale);
  if (sanitized !== message && sanitized.trim()) {
    return sanitized;
  }
  if (message.includes("InputVideoSensitiveContentDetected.PrivacyInformation")) {
    return videoPrivacyMessage;
  }
  return sanitized;
}

function isPendingTask(status: TaskItem["status"]) {
  return status === "creating" || status === "submitted" || status === "processing";
}

const ResultMessage = memo(function ResultMessage({
  task,
  onEdit,
  onEditVideo,
  onExtendVideo,
  onRegenerate,
  onReuseLastFrame,
  onRefresh,
  onPersist,
  onDownload,
  onDelete,
  refreshPending = false,
  persistPending = false,
  persistJustFinished = false,
  deletePending = false,
  sequenceLabel
}: ResultMessageProps) {
  const { locale, t } = useI18n();
  const refinedFailureReason = (() => {
    const localizedSanitized = sanitizeTaskFailureMessage(task.fallbackReason || "", locale);
    if (localizedSanitized !== (task.fallbackReason || "") && localizedSanitized.trim()) {
      return localizedSanitized;
    }
    return prettifyFailureMessage(task.fallbackReason || "", locale, t("error.videoPrivacy"));
  })();
  const statusText =
    task.status === "failed"
      ? refinedFailureReason || t("result.status.failed")
      : task.status === "succeeded"
        ? t("result.status.processing", "Generation complete")
        : task.status === "creating"
          ? t("result.status.creating")
          : t("result.status.processing");
  const modeText = task.operation === "edit"
    ? t("result.mode.edit")
    : task.operation === "extend"
      ? t("result.mode.extend")
      : task.parameters.mode === "frame"
        ? t("result.mode.frame")
        : t("result.mode.reference");
  const compactMetadata = [
    modeText,
    t("result.meta.resolution", undefined, { value: task.parameters.resolution }),
    t("result.meta.ratio", undefined, { value: task.parameters.ratio }),
    t("result.meta.duration", undefined, { value: task.parameters.duration }),
    t("result.meta.count", undefined, { value: task.parameters.count }),
    typeof task.parameters.generateAudio === "boolean" ? t(task.parameters.generateAudio ? "result.meta.audio.on" : "result.meta.audio.off") : null,
    typeof task.parameters.serviceTier === "boolean" ? t(task.parameters.serviceTier ? "result.meta.rendering.on" : "result.meta.rendering.off") : null,
    task.operation === "extend" && task.extendSeconds > 0 ? t("result.meta.extend", undefined, { value: task.extendSeconds }) : null,
    task.parameters.seed.trim() ? t("result.meta.seed", undefined, { value: task.parameters.seed.trim() }) : null,
    typeof task.parameters.cameraFixed === "boolean" ? t(task.parameters.cameraFixed ? "result.meta.camera.on" : "result.meta.camera.off") : null,
    typeof task.parameters.watermark === "boolean" ? t(task.parameters.watermark ? "result.meta.watermark.on" : "result.meta.watermark.off") : null
  ].filter((item): item is string => Boolean(item));
  const stateKicker = task.status === "failed" ? t("result.state.failed") : t("result.state.processing");
  const isPersisted = task.persistentObjectKey.trim() !== "";
  const tokenLabel = task.actualTokens > 0 ? t("result.tokens.actual") : task.displayTokens > 0 ? t("result.tokens.estimated") : "";
  const tokenValue = task.displayTokens > 0 ? `${task.displayTokens} Tokens` : "";
  const showTokenUsage = tokenLabel !== "" && tokenValue !== "";
  const showRefresh = isPendingTask(task.status);
  const supportsVideoOps = (task.executedModel || task.model).includes("2.0");
  const canReuseLastFrame = task.status === "succeeded" && task.lastFrameUrl.trim() !== "";
  const showHeaderStatus = task.status !== "succeeded";
  const articleClassName = `result-message result-message--a2 result-message--incoming${persistPending ? " result-message--persist-pending" : ""}${persistJustFinished ? " result-message--persist-success" : ""}`;
  const videoWrapClassName = `result-message__video-wrap${persistPending ? " result-message__video-wrap--persist-pending" : ""}${persistJustFinished ? " result-message__video-wrap--persist-success" : ""}`;
  const supportingClassName = `result-message__supporting${persistPending ? " result-message__supporting--persist-pending" : ""}${persistJustFinished ? " result-message__supporting--persist-success" : ""}`;

  return (
    <article className={articleClassName}>
      <div className="result-message__bubble-shell result-message__bubble-shell--incoming">
        <span className="result-message__tail result-message__tail--incoming result-message__tail--top-left result-message__tail--notch" aria-hidden="true" />
        <div className="result-message__shell">
          <div className="result-message__head">
            <div className="result-message__header-main">
              <div className="result-message__head-main">
                <div className="result-message__heading-row">
                  <span className="result-message__label result-message__type-title">{sequenceLabel ?? t("result.title")}</span>
                  {sequenceLabel ? <span className="result-message__label-subtle result-message__type-secondary">{t("result.title")}</span> : null}
                </div>
                <div className="result-message__compact-metadata result-message__compact-metadata--a2 result-message__compact-metadata--harmonized">
                  {compactMetadata.map((item) => (
                    <span key={item} className="result-message__compact-metadata-item result-message__type-secondary">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              {showHeaderStatus ? (
                <div className={`result-message__status result-message__type-secondary result-message__status--${task.status}`}>
                  <span className="result-message__status-dot" />
                  <span>{statusText}</span>
                </div>
              ) : null}
            </div>
          </div>

          {task.status === "succeeded" ? (
            <div className="result-message__body result-message__body--stage-left">
              <div className="result-message__media-frame result-message__media-frame--subtle result-message__media-frame--compact-stage result-message__media-frame--stage-left">
                <div className={`${videoWrapClassName} result-message__video-wrap--subtle result-message__video-wrap--compact-stage result-message__video-wrap--flush-stage`}>
                  {persistPending ? <span className="result-message__favorite-sheen" aria-hidden="true" /> : null}
                  {persistJustFinished ? <span className="result-message__favorite-flash" aria-hidden="true" /> : null}
                  <ResultVideoPlayer
                    src={task.resultVideoUrl}
                    title={task.prompt || t("result.preview")}
                    playerKey={task.resultVideoUrl || task.id}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className={`result-message__state-shell${task.status === "failed" ? " result-message__state-shell--failed" : ""}`}>
              <div className={`result-message__state${task.status === "failed" ? " result-message__state--failed" : ""}`}>
                <div className="result-message__state-ripple" />
                <div className="result-message__state-ripple result-message__state-ripple--delay" />
                <div className="result-message__state-orbit" />
                <div className="result-message__state-copy">
                  <span className="result-message__state-kicker">{stateKicker}</span>
                  <span className="result-message__state-title">{statusText}</span>
                </div>
              </div>
            </div>
          )}

          <div className="result-message__footer result-message__footer--harmonized">
            <div className={`${supportingClassName} result-message__supporting--harmonized`}>
              {task.fallbackUsed ? <span className="result-message__note result-message__note-copy result-message__type-secondary">{t("result.executedModel", undefined, { value: task.executedModel })}</span> : null}
              {showTokenUsage ? (
                <span className="result-message__token result-message__type-secondary">
                  <span className="result-message__token-label">{tokenLabel}</span>
                  <span className="result-message__token-value">{tokenValue}</span>
                </span>
              ) : null}
              {canReuseLastFrame ? (
                <button
                  type="button"
                  className="result-message__tailframe-chip"
                  aria-label={t("result.lastFrameReuseAria")}
                  disabled={deletePending || refreshPending}
                  onClick={() => onReuseLastFrame?.(task)}
                >
                  <span className="result-message__tailframe-chip-thumb">
                    <img src={task.lastFrameUrl} alt="" loading="lazy" />
                  </span>
                  <span className="result-message__tailframe-chip-copy">{t("result.lastFrameReuse")}</span>
                </button>
              ) : null}
            </div>

            <div className="result-message__actions-shell result-message__actions-shell--feather">
              <div className="result-message__actions result-message__actions--inline">
                {task.status === "succeeded" ? (
                  <div className="result-message__primary-actions">
                    <Button
                      className="result-message__action result-message__download-cta result-message__download-cta--subtle result-message__action-typography"
                      label={t("result.action.download")}
                      text
                      disabled={deletePending || refreshPending}
                      onClick={() => onDownload?.(task)}
                    />
                  </div>
                ) : null}
                {task.status === "succeeded" && !isPersisted ? (
                  <Button
                    className="result-message__action result-message__action-link result-message__action-typography"
                    label={persistPending ? t("result.action.collecting") : t("result.action.collect")}
                    text
                    disabled={persistPending || deletePending || refreshPending}
                    onClick={() => onPersist?.(task)}
                  />
                ) : null}
                <Button
                  className="result-message__action result-message__action-link result-message__action-typography"
                  label={t("result.action.edit")}
                  text
                  disabled={deletePending || refreshPending}
                  onClick={() => onEdit(task)}
                />
                {task.status === "succeeded" && supportsVideoOps ? (
                  <Button
                    className="result-message__action result-message__action-link result-message__action-typography"
                    label={t("result.action.extend")}
                    text
                    disabled={deletePending || refreshPending}
                    onClick={() => onExtendVideo?.(task)}
                  />
                ) : null}
                <Button
                  className="result-message__action result-message__action-link result-message__action-typography"
                  label={t("result.action.delete")}
                  text
                  disabled={deletePending || refreshPending}
                  onClick={() => onDelete?.(task)}
                />
                <Button
                  className="result-message__action result-message__action-link result-message__action-typography"
                  label={t("result.action.regenerate")}
                  text
                  disabled={deletePending || refreshPending}
                  onClick={() => onRegenerate(task)}
                />
                {showRefresh ? (
                  <button
                    type="button"
                    className={`result-message__refresh-button result-message__refresh-button--tool${refreshPending ? " is-spinning" : ""}`}
                    aria-label={t("result.refresh")}
                    onClick={() => onRefresh?.(task)}
                    disabled={refreshPending || deletePending}
                  >
                    <i className="pi pi-refresh" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
});

export default ResultMessage;
