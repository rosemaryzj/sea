import { useI18n } from "../../i18n/provider";

type SideNoticeProps = {
  message: string;
  onClose: () => void;
};

export default function SideNotice({ message, onClose }: SideNoticeProps) {
  const { t } = useI18n();
  if (!message.trim()) {
    return null;
  }

  return (
    <aside className="workspace-side-notice" role="alert" aria-live="polite">
      <div className="workspace-side-notice__icon" aria-hidden="true">
        <i className="pi pi-exclamation-circle" />
      </div>
      <div className="workspace-side-notice__copy">
        <div className="workspace-side-notice__title">{t("notice.title")}</div>
        <p>{message}</p>
      </div>
      <button type="button" className="workspace-side-notice__close" aria-label={t("notice.close")} onClick={onClose}>
        <i className="pi pi-times" aria-hidden="true" />
      </button>
    </aside>
  );
}
