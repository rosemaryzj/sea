import { useMemo, useState, type MouseEvent } from "react";
import { useI18n } from "../../i18n/provider";
import type { GenerationMode } from "../../types/app";

type ControlRailProps = {
  mode: GenerationMode;
  summaryText: string;
  audioEnabled: boolean;
  priceEstimate: string;
  disabled: boolean;
  condensed?: boolean;
  showMentionTrigger?: boolean;
  showClearAll?: boolean;
  onModeChange: (mode: GenerationMode) => void;
  onOpenParameters: () => void;
  onToggleAudio: () => void;
  onMentionTrigger?: (event: MouseEvent<HTMLButtonElement>) => void;
  onClearAll?: () => void;
  onSubmit: () => void;
};

export default function ControlRail({
  mode,
  summaryText,
  audioEnabled,
  priceEstimate,
  disabled,
  condensed = false,
  showMentionTrigger = false,
  showClearAll = false,
  onModeChange,
  onOpenParameters,
  onToggleAudio,
  onMentionTrigger,
  onClearAll,
  onSubmit
}: ControlRailProps) {
  const { t } = useI18n();
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const modeOptions = useMemo(
    () => [
      { value: "reference" as const, label: t("drawer.mode.reference"), icon: "pi pi-images" },
      { value: "frame" as const, label: t("drawer.mode.frame"), icon: "pi pi-clone" }
    ],
    [t]
  );
  const activeMode = modeOptions.find((option) => option.value === mode) ?? modeOptions[0];

  return (
    <div className={`chatbox-rail chatbox-rail--a2 chatbox-rail--official${condensed ? " is-condensed" : ""}`}>
      <div className="chatbox-rail__toolbar-row">
        <div className="chatbox-rail__mode-shell">
          <div className="chatbox-rail__mode-group">
            <button
              type="button"
              className={`chatbox-rail__mode chatbox-rail__mode-trigger chatbox-rail__feedback-steady${modeMenuOpen ? " is-open" : ""}`}
              onClick={() => setModeMenuOpen((current) => !current)}
            >
              <i className={`chatbox-rail__mode-icon ${activeMode.icon}`} aria-hidden="true" />
              <span className="chatbox-rail__mode-label">{activeMode.label}</span>
              <i className={`pi pi-angle-down chatbox-rail__mode-caret${modeMenuOpen ? " is-open" : ""}`} aria-hidden="true" />
            </button>
            {modeMenuOpen ? (
              <div className="chatbox-rail__mode-menu">
                {modeOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`chatbox-rail__mode-menu-item${option.value === mode ? " is-active" : ""}`}
                    onClick={() => {
                      onModeChange(option.value);
                      setModeMenuOpen(false);
                    }}
                  >
                    <i className={`chatbox-rail__mode-icon ${option.icon}`} aria-hidden="true" />
                    <span>{option.label}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        <div className="chatbox-rail__actions chatbox-rail__meta-group">
          <div className="chatbox-rail__pill-group">
            <button type="button" className="chatbox-rail__summary chatbox-rail__summary-pill chatbox-rail__feedback-steady" onClick={onOpenParameters}>
              <i className="pi pi-sliders-v chatbox-rail__summary-icon" aria-hidden="true" />
              <span className="chatbox-rail__summary-copy">{summaryText}</span>
            </button>
            <button
              type="button"
              className={`chatbox-rail__audio chatbox-rail__audio-pill chatbox-rail__feedback-steady${audioEnabled ? " is-active" : ""}`}
              onClick={onToggleAudio}
            >
              <span className="chatbox-rail__audio-indicator" aria-hidden="true" />
              <i className="pi pi-volume-up chatbox-rail__audio-icon" aria-hidden="true" />
              <span>{t("chatbox.rail.audio")}</span>
            </button>
          </div>
        </div>
        <div className="chatbox-rail__tail chatbox-rail__utility-group">
          {showMentionTrigger ? (
            <button type="button" className="chatbox-rail__action-button chatbox-rail__action-button--mention" onClick={onMentionTrigger}>
              {t("chatbox.rail.mention")}
            </button>
          ) : null}
          {showClearAll ? (
            <button type="button" className="chatbox-rail__action-button" onClick={onClearAll}>
              {t("chatbox.rail.clearAll")}
            </button>
          ) : null}
          <span className="chatbox-rail__token-pill">
            <span className="chatbox-rail__token-copy chatbox-rail__price-copy">
              <span className="chatbox-rail__token-label">{t("chatbox.rail.price")}</span>
              <span className="chatbox-rail__token-price">{priceEstimate}</span>
            </span>
          </span>
          <span className="chatbox-rail__submit-wrap">
            <span className="chatbox-rail__submit-ring">
              <button
                type="button"
                className="chatbox-rail__submit chatbox-rail__send-button"
                aria-label={t("chatbox.rail.submit")}
                onClick={onSubmit}
                disabled={disabled}
              >
                <i className="pi pi-arrow-up" aria-hidden="true" />
              </button>
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
