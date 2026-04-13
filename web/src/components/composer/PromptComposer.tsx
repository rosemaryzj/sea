import { Button } from "primereact/button";
import { InputTextarea } from "primereact/inputtextarea";
import UploadStrip from "./UploadStrip";
import type { AssetKind, ComposerAsset } from "../../types/app";

type PromptComposerProps = {
  disabled: boolean;
  prompt: string;
  uploadedAssets: ComposerAsset[];
  priceEstimate: string;
  onPromptChange: (value: string) => void;
  onUpload: (kind: AssetKind, files: FileList | null) => void;
  onRemoveAsset: (id: string) => void;
  onSubmit: () => void;
};

export default function PromptComposer({
  disabled,
  prompt,
  uploadedAssets,
  priceEstimate,
  onPromptChange,
  onUpload,
  onRemoveAsset,
  onSubmit
}: PromptComposerProps) {
  return (
    <section className="prompt-composer">
      <div className="prompt-composer__halo" aria-hidden="true" />
      <div className="prompt-composer__editor-panel">
        <div className="prompt-composer__head">
          <div>
            <span className="prompt-composer__eyebrow">创作工作台</span>
            <h2 className="prompt-composer__title">上传、描述，然后生成</h2>
          </div>
          <div className="prompt-composer__mode-note">参考生成 / 首尾帧</div>
        </div>
        <UploadStrip disabled={disabled} onUpload={onUpload} />
        <div className="prompt-composer__body">
          <div className="asset-chip-list">
            {uploadedAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                className="asset-chip"
                onClick={() => onRemoveAsset(asset.id)}
                aria-label={`移除${asset.label}`}
              >
                <span className="asset-chip__kind">@{asset.label}</span>
                <i className="pi pi-times" aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="prompt-composer__input-shell">
            <InputTextarea
              autoResize
              rows={7}
              className="prompt-composer__input"
              value={prompt}
              onChange={(event) => onPromptChange(event.target.value)}
              placeholder="描述你想要的视频内容，可通过 @图片1、@视频1、@音频1 引用刚上传的素材。"
            />
          </div>
        </div>
        <div className="prompt-composer__footer">
          <div className="prompt-composer__meta">
            <p className="prompt-composer__meta-label">模型单价</p>
            <strong className="prompt-composer__meta-value">{priceEstimate}</strong>
          </div>
          <Button
            label="开始生成"
            className="prompt-composer__submit"
            onClick={onSubmit}
            disabled={disabled}
            title={disabled ? "请先登录" : "提交生成任务"}
          />
        </div>
      </div>
    </section>
  );
}
