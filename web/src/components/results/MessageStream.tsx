import { forwardRef } from "react";
import { useI18n } from "../../i18n/provider";
import PromptMessage from "./PromptMessage";
import ResultMessage from "./ResultMessage";
import type { TaskItem } from "../../types/app";

type MessageStreamProps = {
  tasks: TaskItem[];
  historyLoading?: boolean;
  historyLoadingMore?: boolean;
  historyHasMore?: boolean;
  onEdit: (task: TaskItem) => void;
  onEditVideo?: (task: TaskItem) => void;
  onExtendVideo?: (task: TaskItem) => void;
  onRegenerate: (task: TaskItem) => void;
  onReuseLastFrame?: (task: TaskItem) => void;
  onRefresh?: (task: TaskItem) => void;
  onPersist?: (task: TaskItem) => void;
  onDownload?: (task: TaskItem) => void;
  onDelete?: (task: TaskItem) => void;
  onLoadMore?: () => void;
  refreshingTaskIDs?: string[];
  persistingTaskIDs?: string[];
  persistSuccessTaskIDs?: string[];
  deletingTaskIDs?: string[];
};

function groupTasks(tasks: TaskItem[]) {
  const groups: Array<{ key: string; renderKey: string; tasks: TaskItem[] }> = [];

  tasks.forEach((task) => {
    const groupKey = task.batchKey ?? task.id;
    const lastGroup = groups[groups.length - 1];

    if (lastGroup && lastGroup.key === groupKey) {
      lastGroup.tasks.push(task);
      return;
    }

    groups.push({ key: groupKey, renderKey: `${groupKey}-${groups.length}`, tasks: [task] });
  });

  return groups;
}

const MessageStream = forwardRef<HTMLElement, MessageStreamProps>(function MessageStream(
  { tasks, historyLoading = false, historyLoadingMore = false, historyHasMore = false, onEdit, onEditVideo, onExtendVideo, onRegenerate, onReuseLastFrame, onRefresh, onPersist, onDownload, onDelete, onLoadMore, refreshingTaskIDs = [], persistingTaskIDs = [], persistSuccessTaskIDs = [], deletingTaskIDs = [] },
  ref
) {
  const { t } = useI18n();
  if (tasks.length === 0) {
    return (
      <section ref={ref} className={`message-stream${historyLoading ? " is-history-loading" : ""}`}>
        <div className="message-stream__empty">
          <div className="message-stream__empty-ghost">
            <div className="message-stream__empty-illustration" aria-hidden="true">
              <span className="message-stream__empty-orbit" />
              <span className="message-stream__empty-card-shape" />
              <span className="message-stream__empty-play" />
            </div>
            <p className="message-stream__empty-title">{t("stream.empty")}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className={`message-stream${historyLoading ? " is-history-loading" : ""}`}>
      <div className="message-stream__intro">
        <div className="message-stream__intro-copy">
          <span className="message-stream__intro-eyebrow">{t("stream.history")}</span>
        </div>
        <div className="message-stream__intro-meta">
          {historyLoading ? <span className="message-stream__intro-refresh">{t("stream.updating")}</span> : null}
          <span className="message-stream__intro-count">{t("stream.count", undefined, { count: tasks.length })}</span>
        </div>
      </div>
      {groupTasks(tasks).map((group) => (
        <div key={group.renderKey} className="message-stream__batch">
          <div className="message-stream__group">
            <div className="message-stream__prompt-wrap">
              <PromptMessage task={group.tasks[0]} />
            </div>
            <div className={`message-stream__reply${group.tasks.length > 1 ? " is-batch" : " message-stream__reply--single message-stream__reply--single-left message-stream__reply--single-refined message-stream__reply--single-balanced"}`}>
              {group.tasks.length > 1 ? (
                <div className="message-stream__batch-head">
                  <span className="message-stream__batch-count">{t("stream.batchCount", undefined, { count: group.tasks.length })}</span>
                </div>
              ) : null}
              <div className={`message-stream__results${group.tasks.length > 1 ? " message-stream__results--batch" : " message-stream__results--single"}`}>
                {group.tasks.map((task, index) => (
                  <ResultMessage
                    key={task.id}
                    task={task}
                    onEdit={onEdit}
                    onEditVideo={onEditVideo}
                    onExtendVideo={onExtendVideo}
                    onRegenerate={onRegenerate}
                    onReuseLastFrame={onReuseLastFrame}
                    onRefresh={onRefresh}
                    onPersist={onPersist}
                    onDownload={onDownload}
                    onDelete={onDelete}
                    refreshPending={refreshingTaskIDs.includes(task.id)}
                    persistPending={persistingTaskIDs.includes(task.id)}
                    persistJustFinished={persistSuccessTaskIDs.includes(task.id)}
                    deletePending={deletingTaskIDs.includes(task.id)}
                    sequenceLabel={group.tasks.length > 1 ? `${t("stream.sequence")} ${String(index + 1).padStart(2, "0")}` : undefined}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}
      {historyHasMore && onLoadMore ? (
        <div className="message-stream__load-more-wrap">
          <button
            type="button"
            className="message-stream__load-more"
            onClick={onLoadMore}
            disabled={historyLoadingMore}
            aria-label={t("stream.loadMore")}
          >
            {historyLoadingMore ? t("stream.loadingMore") : t("stream.loadMore")}
          </button>
        </div>
      ) : null}
    </section>
  );
});

export default MessageStream;
