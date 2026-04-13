import type { AssetKind } from "../../types/app";

type MediaThumbProps = {
  kind?: AssetKind;
  previewUrl?: string;
  label?: string;
  className?: string;
  mediaClassName?: string;
  iconClassName?: string;
};

function resolveIcon(kind?: AssetKind): string {
  if (kind === "video") {
    return "pi-video";
  }
  if (kind === "audio") {
    return "pi-volume-up";
  }
  return "pi-image";
}

export default function MediaThumb({
  kind,
  previewUrl,
  label = "",
  className,
  mediaClassName,
  iconClassName
}: MediaThumbProps) {
  const hasPreview = typeof previewUrl === "string" && previewUrl.trim().length > 0;

  if (kind === "image" && hasPreview) {
    return <img className={mediaClassName} src={previewUrl} alt={label} />;
  }

  if (kind === "video" && hasPreview) {
    return (
      <video
        className={mediaClassName}
        src={previewUrl}
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        aria-label={label || "视频预览"}
      />
    );
  }

  return (
    <span className={iconClassName ?? className} aria-hidden="true">
      <i className={`pi ${resolveIcon(kind)}`} />
    </span>
  );
}
