import { useRef } from "react";
import { useI18n } from "../../i18n/provider";
import type { AssetKind, AssetSlot, ComposerAsset, GenerationMode } from "../../types/app";
import MediaThumb from "../shared/MediaThumb";

const referenceEntries: Array<{ slot: AssetSlot; kind: AssetKind; label: string; icon: string }> = [
  { slot: "image", kind: "image", label: "图片", icon: "pi-image" },
  { slot: "video", kind: "video", label: "视频", icon: "pi-video" },
  { slot: "audio", kind: "audio", label: "音频", icon: "pi-volume-up" }
];

const frameEntries: Array<{ slot: AssetSlot; kind: AssetKind; label: string; helper: string; limit: string; icon: string }> = [
  { slot: "first_frame", kind: "image", label: "首帧", helper: "起始画面", limit: "单张图片", icon: "pi-step-forward-alt" },
  { slot: "last_frame", kind: "image", label: "尾帧", helper: "结束画面", limit: "单张图片", icon: "pi-stop" }
];

type ModeUploadSlotsProps = {
  mode: GenerationMode;
  assetLimits: Partial<Record<AssetSlot, number>>;
  uploadedAssets: ComposerAsset[];
  baseVideoAsset?: ComposerAsset | null;
  disabled: boolean;
  onUpload: (slot: AssetSlot, kind: AssetKind, files: File[]) => void;
  onRemoveAsset?: (id: string) => void;
};

function inferReferenceKind(file: File): AssetKind | null {
  const fileType = file.type.toLowerCase();
  if (fileType.startsWith("image/")) {
    return "image";
  }
  if (fileType.startsWith("video/")) {
    return "video";
  }
  if (fileType.startsWith("audio/")) {
    return "audio";
  }

  const fileName = file.name.toLowerCase();
  if (/\.(png|jpe?g|webp|gif|bmp|heic|heif|avif)$/i.test(fileName)) {
    return "image";
  }
  if (/\.(mp4|mov|mkv|avi|webm|m4v)$/i.test(fileName)) {
    return "video";
  }
  if (/\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(fileName)) {
    return "audio";
  }
  return null;
}

function UnifiedReferenceUploadSlot({
  disabled,
  count,
  onUpload,
  className = ""
}: {
  disabled: boolean;
  count: number;
  onUpload: (slot: AssetSlot, kind: AssetKind, files: File[]) => void;
  className?: string;
}) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div
      className={`chatbox-upload__slot chatbox-upload__slot-size-reference chatbox-upload__slot-compact chatbox-upload__slot--unified chatbox-upload__slot--condensed-wide ${className}${disabled ? " is-disabled" : ""}`.trim()}
      onClick={() => {
        if (!disabled) {
          fileInputRef.current?.click();
        }
      }}
      onKeyDown={(event) => {
        if (disabled) {
          return;
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          fileInputRef.current?.click();
        }
      }}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={t("upload.input.reference")}
    >
      <input
        ref={fileInputRef}
        type="file"
        className="chatbox-upload__input"
        aria-hidden="true"
        tabIndex={-1}
        disabled={disabled}
        accept="image/*,video/*,audio/*"
        multiple
        onChange={(event) => {
          const nextFiles = event.currentTarget.files ? Array.from(event.currentTarget.files) : [];
          const grouped: Record<AssetKind, File[]> = { image: [], video: [], audio: [] };
          nextFiles.forEach((file) => {
            const kind = inferReferenceKind(file);
            if (!kind) {
              return;
            }
            grouped[kind].push(file);
          });
          referenceEntries.forEach((entry) => {
            if (grouped[entry.kind].length > 0) {
              onUpload(entry.slot, entry.kind, grouped[entry.kind]);
            }
          });
          event.currentTarget.value = "";
        }}
      />
      <span className={`chatbox-upload__slot-accent${count > 0 ? " is-filled" : ""}${disabled ? " is-disabled" : ""}`} aria-hidden="true" />
      <span className={`chatbox-upload__slot-surface chatbox-upload__slot-surface--soft chatbox-upload__slot-surface--condensed-balanced${count > 0 ? " is-filled" : ""}${disabled ? " is-disabled" : ""}`}>
        <span className="chatbox-upload__badge-ring">
          <span className="chatbox-upload__badge">
            <i className="pi pi-plus" aria-hidden="true" />
          </span>
        </span>
        <span className="chatbox-upload__label chatbox-upload__label--condensed-tight">{t("upload.unified")}</span>
        <span className="chatbox-upload__hint">{count > 0 ? t("upload.fileCount", undefined, { count }) : ""}</span>
      </span>
    </div>
  );
}

function UploadSlot({
  slot,
  label,
  kind,
  icon,
  disabled,
  count,
  removableAsset,
  referenceSize = false,
  className = "",
  onUpload,
  onRemoveAsset
}: {
  slot: AssetSlot;
  label: string;
  kind: AssetKind;
  icon: string;
  disabled: boolean;
  count: number;
  removableAsset?: ComposerAsset;
  referenceSize?: boolean;
  className?: string;
  onUpload: (slot: AssetSlot, kind: AssetKind, files: File[]) => void;
  onRemoveAsset?: (id: string) => void;
}) {
  const { t } = useI18n();
  const accentClassName = `chatbox-upload__slot-accent${count > 0 ? " is-filled" : ""}${disabled ? " is-disabled" : ""}`;
  const sizeClassName = referenceSize ? " chatbox-upload__slot-size-reference chatbox-upload__slot-compact" : "";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div
      className={`chatbox-upload__slot${sizeClassName} ${className}${disabled ? " is-disabled" : ""}`.trim()}
      onClick={(event) => {
        if (disabled) {
          return;
        }
        const target = event.target as HTMLElement;
        if (target.closest(".chatbox-upload__remove")) {
          return;
        }
        fileInputRef.current?.click();
      }}
      onKeyDown={(event) => {
        if (disabled) {
          return;
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          fileInputRef.current?.click();
        }
      }}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={t("upload.input.slot", undefined, { label })}
    >
      <input
        ref={fileInputRef}
        type="file"
        className="chatbox-upload__input"
        aria-hidden="true"
        tabIndex={-1}
        disabled={disabled}
        accept={kind === "image" ? "image/*" : kind === "video" ? "video/*" : "audio/*"}
        multiple={slot === "image" || slot === "video" || slot === "audio"}
        onChange={(event) => {
          const nextFiles = event.currentTarget.files ? Array.from(event.currentTarget.files) : [];
          onUpload(slot, kind, nextFiles);
          event.currentTarget.value = "";
        }}
      />
      <span className={accentClassName} aria-hidden="true" />
      <span className={`chatbox-upload__slot-surface chatbox-upload__slot-surface--soft${count > 0 ? " is-filled" : ""}${disabled ? " is-disabled" : ""}`}>
        <span className="chatbox-upload__badge-ring">
          <span className="chatbox-upload__badge">
            <i className={`pi ${icon}`} aria-hidden="true" />
          </span>
        </span>
        <span className="chatbox-upload__label">{label}</span>
        <span className="chatbox-upload__hint">{count > 0 ? t("upload.fileCount", undefined, { count }) : ""}</span>
        {removableAsset && onRemoveAsset ? (
          <button
            type="button"
            className="chatbox-upload__remove"
            aria-label={t("upload.remove", undefined, { label: removableAsset.label })}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onRemoveAsset(removableAsset.id);
            }}
          >
            <i className="pi pi-times" aria-hidden="true" />
          </button>
        ) : null}
      </span>
    </div>
  );
}

function AssetCard({
  asset,
  onRemoveAsset
}: {
  asset: ComposerAsset;
  onRemoveAsset?: (id: string) => void;
}) {
  const { t } = useI18n();
  const isLocked = asset.locked === true;

  return (
    <div className={`chatbox-upload__asset-card chatbox-upload__asset-card--${asset.kind}${isLocked ? " is-locked" : ""}`}>
      <div className="chatbox-upload__asset-thumb">
        <MediaThumb
          kind={asset.kind}
          previewUrl={asset.previewUrl}
          label={asset.label}
          mediaClassName="chatbox-upload__asset-image"
          iconClassName="chatbox-upload__asset-icon"
        />
      </div>
      <span className="chatbox-upload__asset-name">{asset.label}</span>
      {isLocked ? (
        <span className="chatbox-upload__asset-lock" aria-hidden="true">
          <i className="pi pi-lock" />
        </span>
      ) : null}
      {!isLocked && onRemoveAsset ? (
        <button
          type="button"
          className="chatbox-upload__asset-remove"
          aria-label={t("upload.remove", undefined, { label: asset.label })}
          onClick={() => onRemoveAsset(asset.id)}
        >
          <i className="pi pi-times" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export function UploadedAssetStrip({
  assets,
  mode,
  onRemoveAsset
}: {
  assets: ComposerAsset[];
  mode: GenerationMode;
  onRemoveAsset?: (id: string) => void;
}) {
  if (assets.length === 0) {
    return null;
  }

  return (
    <div className={`chatbox-upload__asset-strip chatbox-upload__asset-strip--${mode}`}>
      {assets.map((asset) => (
        <AssetCard key={asset.id} asset={asset} onRemoveAsset={onRemoveAsset} />
      ))}
    </div>
  );
}

export default function ModeUploadSlots({ mode, assetLimits, uploadedAssets, baseVideoAsset, disabled, onUpload, onRemoveAsset }: ModeUploadSlotsProps) {
  const _unusedBaseVideoAsset = baseVideoAsset;
  void _unusedBaseVideoAsset;

  if (mode === "frame") {
    const visibleFrameEntries = frameEntries.filter((entry) => (assetLimits[entry.slot] ?? 0) > 0);

    return (
      <div className="chatbox-upload chatbox-upload--frame chatbox-upload--frame-tight chatbox-upload--frame-official">
        <div className="chatbox-upload__frame-row">
          {visibleFrameEntries[0] ? (
            <UploadSlot
              slot={visibleFrameEntries[0].slot}
              label={visibleFrameEntries[0].label}
              kind={visibleFrameEntries[0].kind}
              icon={visibleFrameEntries[0].icon}
              disabled={disabled}
              count={uploadedAssets.filter((asset) => asset.slot === visibleFrameEntries[0].slot).length}
              removableAsset={uploadedAssets.find((asset) => asset.slot === visibleFrameEntries[0].slot)}
              referenceSize
              className="chatbox-upload__slot--official-frame"
              onUpload={onUpload}
              onRemoveAsset={onRemoveAsset}
            />
          ) : null}
          {visibleFrameEntries.length > 1 ? (
            <div className="chatbox-upload__connector chatbox-upload__connector--compact" aria-hidden="true">
              <i className="pi pi-arrow-right-arrow-left" />
            </div>
          ) : null}
          {visibleFrameEntries.slice(1).map((entry) => (
            <UploadSlot
              key={entry.slot}
              slot={entry.slot}
              label={entry.label}
              kind={entry.kind}
              icon={entry.icon}
              disabled={disabled}
              count={uploadedAssets.filter((asset) => asset.slot === entry.slot).length}
              removableAsset={uploadedAssets.find((asset) => asset.slot === entry.slot)}
              referenceSize
              className="chatbox-upload__slot--official-frame"
              onUpload={onUpload}
              onRemoveAsset={onRemoveAsset}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="chatbox-upload chatbox-upload--reference chatbox-upload--reference-unified chatbox-upload--reference-official">
      <div className="chatbox-upload__entry-row">
        <UnifiedReferenceUploadSlot
          disabled={disabled}
          count={uploadedAssets.length}
          className="chatbox-upload__slot--official-reference"
          onUpload={onUpload}
        />
      </div>
    </div>
  );
}
