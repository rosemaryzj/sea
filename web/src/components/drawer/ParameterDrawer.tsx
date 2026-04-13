import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { useI18n } from "../../i18n/provider";
import { generateAutoSeed } from "../../lib/seed";
import {
  createDefaultParamsForModelAndMode,
  getModeCapability,
  normalizeParamsForModelAndMode,
  type ModelCapabilityMap
} from "../../lib/modelCapabilities";
import type { GenerationMode, GenerationParams, ModelValue } from "../../types/app";

type ParameterDrawerProps = {
  open: boolean;
  selectedModel: ModelValue;
  capabilityMap: ModelCapabilityMap;
  onHide: () => void;
  params: GenerationParams;
  tokenEstimate: number;
  seedError?: string;
  onChange: (next: GenerationParams) => void;
};

function clampDuration(value: number, durations: GenerationParams["duration"][]) {
  const min = Math.min(...durations);
  const max = Math.max(...durations);
  return Math.min(max, Math.max(min, Math.round(value))) as GenerationParams["duration"];
}

function clampCount(value: number, maxCount: GenerationParams["count"]) {
  return Math.min(maxCount, Math.max(1, Math.round(value))) as GenerationParams["count"];
}

function secondsToHours(seconds: number) {
  return Math.min(72, Math.max(1, Math.round(seconds / 3600)));
}

function hoursToSeconds(hours: number) {
  return Math.min(72, Math.max(1, Math.round(hours))) * 3600;
}

function getSliderFillPercent(value: number, min: number, max: number) {
  if (max <= min) {
    return 100;
  }
  return ((value - min) / (max - min)) * 100;
}

function ChoiceButton({
  active,
  label,
  onClick
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`parameter-choice${active ? " is-active" : ""}`} onClick={onClick}>
      {label}
    </button>
  );
}

function ToggleRow({
  label,
  active,
  onToggle
}: {
  label: string;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="parameter-toggle-row">
      <span className="parameter-field__label parameter-field__label--dotted">{label}</span>
      <button
        type="button"
        aria-label={label}
        className={`toggle-pill toggle-pill-refined parameter-toggle${active ? " is-active" : ""}`}
        onClick={onToggle}
      >
        <span className="toggle-pill__thumb-refined" />
      </button>
    </div>
  );
}

function SliderField({
  id,
  label,
  value,
  min,
  max,
  unitLabel,
  ariaLabel,
  onChange,
  compactModeLabel
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  unitLabel: string;
  ariaLabel: string;
  onChange: (value: number) => void;
  compactModeLabel?: string;
}) {
  const fillPercent = useMemo(() => getSliderFillPercent(value, min, max), [value, min, max]);

  return (
    <section className="parameter-field">
      <label htmlFor={id} className="parameter-field__label">
        {label}
      </label>
      {compactModeLabel ? (
        <div className="parameter-mini-mode" aria-hidden="true">
          <span className="parameter-mini-mode__item is-active">{compactModeLabel}</span>
        </div>
      ) : null}
      <div className="parameter-slider parameter-slider--official">
        <input
          id={id}
          aria-label={ariaLabel}
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          className="parameter-slider__control parameter-slider__control--official"
          style={{ "--slider-fill-percent": `${fillPercent}%` } as CSSProperties}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <span className="parameter-slider__value-badge parameter-slider__value-badge--official" style={{ fontVariantNumeric: "tabular-nums" }}>
          {value}
          {unitLabel}
        </span>
      </div>
    </section>
  );
}

export default function ParameterDrawer({
  open,
  selectedModel,
  capabilityMap,
  onHide,
  params,
  tokenEstimate: _tokenEstimate,
  seedError = "",
  onChange
}: ParameterDrawerProps) {
  const { t } = useI18n();
  const capability = getModeCapability(selectedModel, params.mode, capabilityMap);
  const [seedDraft, setSeedDraft] = useState(params.seed);
  const [advancedOpen, setAdvancedOpen] = useState(true);
  const durationMin = Math.min(...capability.supportedDurations);
  const durationMax = Math.max(...capability.supportedDurations);
  const timeoutHours = secondsToHours(params.timeout ?? capability.defaultExecutionTimeout);

  useEffect(() => {
    setSeedDraft(params.seed);
  }, [params.seed]);

  function update(next: Partial<GenerationParams>) {
    onChange(normalizeParamsForModelAndMode(selectedModel, params.mode, { ...params, ...next }, capabilityMap));
  }

  function commitSeed(nextSeed: string) {
    update({ seed: nextSeed });
  }

  const supportsAdvanced = capability.supportsWebSearch || capability.supportsExecutionTimeout;
  const modeOptions: Array<{ label: string; value: GenerationMode }> = [
    { label: t("drawer.mode.reference"), value: "reference" },
    { label: t("drawer.mode.frame"), value: "frame" }
  ];

  return (
    <aside className={`parameter-drawer parameter-drawer--right${open ? " is-open" : ""}`} aria-hidden={!open}>
      <div className="parameter-drawer__header">
        <div className="parameter-drawer__header-main">
          <h2 className="parameter-drawer__header-title-tight">{t("drawer.title")}</h2>
        </div>
        <div className="parameter-drawer__header-actions parameter-drawer__header-actions-compact">
          <Button
            text
            icon="pi pi-refresh"
            className="parameter-drawer__icon-button-compact parameter-drawer__icon-button-thin"
            aria-label={t("drawer.reset")}
            onClick={() => onChange(createDefaultParamsForModelAndMode(selectedModel, params.mode, undefined, capabilityMap))}
          />
          <Button
            text
            icon="pi pi-times"
            className="parameter-drawer__icon-button-compact parameter-drawer__icon-button-thin"
            aria-label={t("drawer.close")}
            onClick={onHide}
          />
        </div>
      </div>

      <div className="parameter-drawer__body parameter-drawer__body--official">
        <section className="parameter-field">
          <span className="parameter-field__label">{t("drawer.mode")}</span>
          <div className="parameter-segmented parameter-segmented--two">
            {modeOptions.map((option) => (
              <ChoiceButton
                key={option.value}
                active={params.mode === option.value}
                label={option.label}
                onClick={() => onChange(createDefaultParamsForModelAndMode(selectedModel, option.value, undefined, capabilityMap))}
              />
            ))}
          </div>
        </section>

        <section className="parameter-field">
          <span className="parameter-field__label">{t("drawer.ratio")}</span>
          <div className="parameter-choice-grid">
            {capability.supportedRatios.map((option) => (
              <ChoiceButton
                key={option}
                active={params.ratio === option}
                label={option === "adaptive" ? t("drawer.ratio.adaptive") : option}
                onClick={() => update({ ratio: option })}
              />
            ))}
          </div>
        </section>

        <section className="parameter-field">
          <span className="parameter-field__label">{t("drawer.resolution")}</span>
          <div className={`parameter-segmented${capability.supportedResolutions.length === 2 ? " parameter-segmented--two" : ""}`}>
            {capability.supportedResolutions.map((option) => (
              <ChoiceButton key={option} active={params.resolution === option} label={option} onClick={() => update({ resolution: option })} />
            ))}
          </div>
        </section>

        <SliderField
          id="parameter-duration-slider"
          label={t("drawer.duration")}
          value={params.duration}
          min={durationMin}
          max={durationMax}
          unitLabel={t("drawer.duration.unit")}
          ariaLabel={t("drawer.duration.aria")}
          compactModeLabel={t("drawer.duration.compact")}
          onChange={(value) => update({ duration: clampDuration(value, capability.supportedDurations) })}
        />

        <SliderField
          id="parameter-count-slider"
          label={t("drawer.count")}
          value={params.count}
          min={1}
          max={capability.maxCount}
          unitLabel={t("drawer.count.unit")}
          ariaLabel={t("drawer.count.aria")}
          onChange={(value) => update({ count: clampCount(value, capability.maxCount) })}
        />

        {capability.supportsGenerateAudio ? (
          <ToggleRow label={t("drawer.audio")} active={Boolean(params.generateAudio)} onToggle={() => update({ generateAudio: !params.generateAudio })} />
        ) : null}
        {capability.supportsWatermark ? (
          <ToggleRow label={t("drawer.watermark")} active={Boolean(params.watermark)} onToggle={() => update({ watermark: !params.watermark })} />
        ) : null}
        {capability.supportsServiceTier ? (
          <section className="parameter-field parameter-field--toggle-note">
            <ToggleRow label={t("drawer.rendering")} active={Boolean(params.serviceTier)} onToggle={() => update({ serviceTier: !params.serviceTier })} />
            <p className="parameter-field__hint parameter-field__hint--toggle-note">
              {t("drawer.rendering.hint")}
            </p>
          </section>
        ) : null}
        {capability.supportsReturnLastFrame ? (
          <ToggleRow
            label={t("drawer.lastFrame")}
            active={Boolean(params.returnLastFrame)}
            onToggle={() => update({ returnLastFrame: !params.returnLastFrame })}
          />
        ) : null}

        <section className="parameter-field">
          <span className="parameter-field__label parameter-field__label--dotted">{t("drawer.seed")}</span>
          <div className="parameter-seed-row">
            <InputText
              value={seedDraft}
              onChange={(event) => {
                const nextSeed = event.target.value;
                setSeedDraft(nextSeed);
                commitSeed(nextSeed);
              }}
              onBlur={() => {
                const trimmedSeed = seedDraft.trim();
                if (trimmedSeed !== seedDraft) {
                  setSeedDraft(trimmedSeed);
                }
                commitSeed(trimmedSeed);
              }}
              placeholder={t("drawer.seed.placeholder")}
              className={`parameter-drawer__input parameter-drawer__input--official${seedError ? " parameter-drawer__input--invalid" : ""}`}
            />
            <Button
              text
              icon="pi pi-sparkles"
              aria-label={t("drawer.seed.random")}
              className="parameter-seed-row__random"
              onClick={() => {
                const randomSeed = String(generateAutoSeed());
                setSeedDraft(randomSeed);
                commitSeed(randomSeed);
              }}
            />
          </div>
          <p className="parameter-field__hint">{t("drawer.seed.hint")}</p>
          {seedError ? <p className="parameter-section__error">{seedError}</p> : null}
        </section>

        {supportsAdvanced ? (
          <section className="parameter-advanced">
            <button
              type="button"
              className="parameter-advanced__header"
              onClick={() => setAdvancedOpen((current) => !current)}
              aria-expanded={advancedOpen}
            >
              <span className="parameter-advanced__title">{t("drawer.advanced")}</span>
              <i className={`pi pi-angle-${advancedOpen ? "up" : "down"}`} aria-hidden="true" />
            </button>
            {advancedOpen ? (
              <div className="parameter-advanced__body">
                {capability.supportsWebSearch ? (
                  <ToggleRow label={t("drawer.webSearch")} active={Boolean(params.webSearch)} onToggle={() => update({ webSearch: !params.webSearch })} />
                ) : null}
                {capability.supportsExecutionTimeout ? (
                  <SliderField
                    id="parameter-timeout-slider"
                    label={t("drawer.timeout")}
                    value={timeoutHours}
                    min={1}
                    max={72}
                    unitLabel={t("drawer.timeout.unit")}
                    ariaLabel={t("drawer.timeout.aria")}
                    onChange={(value) => update({ timeout: hoursToSeconds(value) })}
                  />
                ) : null}
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
    </aside>
  );
}
