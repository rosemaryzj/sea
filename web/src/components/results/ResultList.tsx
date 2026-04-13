import ResultCard from "./ResultCard";
import ResultCardSkeleton from "./ResultCardSkeleton";
import type { TaskItem } from "../../types/app";

type ResultListProps = {
  tasks: TaskItem[];
  onRegenerate: (task: TaskItem) => void;
};

export default function ResultList({ tasks, onRegenerate }: ResultListProps) {
  return (
    <section className="result-flow" aria-label="生成结果列表">
      {tasks.map((task) =>
        task.status === "succeeded" ? (
          <ResultCard key={task.id} task={task} onRegenerate={onRegenerate} />
        ) : (
          <ResultCardSkeleton key={task.id} />
        )
      )}
    </section>
  );
}
