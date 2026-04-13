import type { AssetKind } from "../../types/app";

type UploadStripProps = {
  disabled: boolean;
  onUpload: (kind: AssetKind, files: FileList | null) => void;
};

const entries: Array<{ kind: AssetKind; title: string; icon: string; hint: string }> = [
  { kind: "image", title: "图片", icon: "pi pi-image", hint: "参考图 / 首尾帧" },
  { kind: "video", title: "视频", icon: "pi pi-video", hint: "视频片段参考" },
  { kind: "audio", title: "音频", icon: "pi pi-volume-up", hint: "配音 / 音乐" }
];

export default function UploadStrip({ disabled, onUpload }: UploadStripProps) {
  return (
    <div className="upload-strip">
      <div className="upload-strip__tiles">
        {entries.map((entry) => (
          <label key={entry.kind} className={`upload-tile${disabled ? " is-disabled" : ""}`}>
            <input
              hidden
              type="file"
              accept={
                entry.kind === "image"
                  ? "image/*"
                  : entry.kind === "video"
                    ? "video/*"
                    : "audio/*"
              }
              multiple
              disabled={disabled}
              onChange={(event) => {
                onUpload(entry.kind, event.target.files);
                event.currentTarget.value = "";
              }}
            />
            <span className="upload-tile__icon">
              <i className={entry.icon} aria-hidden="true" />
            </span>
            <span className="upload-tile__copy">
              <span className="upload-tile__title">{entry.title}</span>
              <span className="upload-tile__hint">{entry.hint}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="upload-strip__guide">{disabled ? "请先登录后上传" : "支持 @图片1 / @视频1 / @音频1 引用上传素材"}</p>
    </div>
  );
}
