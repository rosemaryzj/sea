import { memo } from "react";
import { useI18n } from "../../i18n/provider";
import type { TaskItem } from "../../types/app";
import MediaThumb from "../shared/MediaThumb";

type PromptMessageProps = {
  task: TaskItem;
};

const PROMPT_MENTION_PATTERN = /@(图片\d+|视频\d+|音频\d+|首帧\d+|尾帧\d+)/g;

type PromptSegment =
  | {
      type: "text";
      value: string;
      key: string;
    }
  | {
      type: "mention";
      token: string;
      key: string;
      kind?: "image" | "video" | "audio";
      previewUrl?: string;
    };

function splitPromptSegments(task: TaskItem): PromptSegment[] {
  const source = task.prompt ?? "";
  if (!source) {
    return [];
  }

  const assetByLabel = new Map((task.replayAssets ?? []).map((asset) => [asset.label, asset]));
  const segments: PromptSegment[] = [];
  let lastIndex = 0;
  let sequence = 0;

  for (const match of source.matchAll(PROMPT_MENTION_PATTERN)) {
    const token = match[0];
    const label = match[1];
    const start = match.index ?? 0;
    if (start > lastIndex) {
      const text = source.slice(lastIndex, start);
      if (text) {
        segments.push({ type: "text", value: text, key: `text-${sequence}` });
        sequence += 1;
      }
    }
    const linked = assetByLabel.get(label);
    segments.push({
      type: "mention",
      token,
      key: `mention-${sequence}`,
      kind: linked?.kind,
      previewUrl: linked?.previewUrl
    });
    sequence += 1;
    lastIndex = start + token.length;
  }

  if (lastIndex < source.length) {
    segments.push({ type: "text", value: source.slice(lastIndex), key: `text-${sequence}` });
  }

  return segments;
}

const PromptMessage = memo(function PromptMessage({ task }: PromptMessageProps) {
  const { locale, t } = useI18n();
  const statusText =
    task.status === "failed"
      ? t("prompt.status.failed")
      : task.status === "succeeded"
        ? t("prompt.status.succeeded")
        : task.status === "creating"
          ? t("prompt.status.creating")
          : t("prompt.status.submitted");
  const promptSegments = splitPromptSegments(task);

  return (
    <article className="prompt-message prompt-message--outgoing">
      <div className="prompt-message__bubble-shell prompt-message__bubble-shell--outgoing prompt-message__bubble-shell--outgoing-balanced">
        <span className="prompt-message__tail prompt-message__tail--outgoing prompt-message__tail--top-right prompt-message__tail--notch" aria-hidden="true" />
        <div className="prompt-message__bubble">
          <div className="prompt-message__head">
            <div className="prompt-message__head-main">
              <div className="prompt-message__label prompt-message__type-kicker">{t("prompt.label")}</div>
              <span className="prompt-message__time prompt-message__type-secondary">{new Date(task.createdAt).toLocaleString(locale === "en" ? "en-US" : "zh-CN")}</span>
            </div>
            <span className={`prompt-message__status prompt-message__type-secondary prompt-message__status--${task.status}`}>{statusText}</span>
          </div>
          <div className="prompt-message__inline">
            {promptSegments.map((segment) => {
              if (segment.type === "mention") {
                return (
                  <span key={segment.key} className="prompt-message__mention">
                    <span className="prompt-message__mention-thumb" aria-hidden="true">
                      <MediaThumb
                        kind={segment.kind}
                        previewUrl={segment.previewUrl}
                        label={segment.token}
                        mediaClassName="prompt-message__mention-media"
                        iconClassName="prompt-message__mention-icon"
                      />
                  </span>
                    <span className="prompt-message__mention-token prompt-message__type-link">{segment.token}</span>
                  </span>
                );
              }
              return (
                <span key={segment.key} className="prompt-message__inline-text prompt-message__text-refined prompt-message__type-body">
                  {segment.value}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
});

export default PromptMessage;
