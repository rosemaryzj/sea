import { Button } from "primereact/button";
import type { TaskItem } from "../../types/app";

type ResultCardProps = {
  task: TaskItem;
  onRegenerate: (task: TaskItem) => void;
};

export default function ResultCard({ task, onRegenerate }: ResultCardProps) {
  return (
    <article className="result-card result-card__gallery-shell">
      <div className="result-card__media-shell">
        <div className="result-card__media-top">
          <span className="result-card__badge">已完成</span>
          <span className="result-card__badge result-card__badge--soft">{task.parameters.ratio}</span>
        </div>
        <video className="result-card__video" controls src={task.resultVideoUrl} />
      </div>
      <div className="result-card__body">
        <div className="result-card__headline">
          <p className="result-card__prompt">{task.prompt}</p>
          <p className="result-card__model">
            {task.fallbackUsed ? `实际执行 ${task.executedModel}` : task.model}
          </p>
        </div>
        <div className="result-card__tags">
          <span>{task.parameters.resolution}</span>
          <span>{task.parameters.duration}s</span>
          <span>x{task.parameters.count}</span>
          <span>{task.parameters.generateAudio ? "含音频" : "无音频"}</span>
        </div>
      </div>
      <div className="result-card__footer result-card__action-row">
        <span className="result-card__time">{new Date(task.createdAt).toLocaleString("zh-CN")}</span>
        <Button label="重新生成" text onClick={() => onRegenerate(task)} />
      </div>
    </article>
  );
}
