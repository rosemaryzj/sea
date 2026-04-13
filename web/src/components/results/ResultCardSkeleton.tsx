export default function ResultCardSkeleton() {
  return (
    <article className="result-skeleton-card" data-testid="result-skeleton-card">
      <div className="result-skeleton-card__topline" />
      <div className="result-skeleton-card__media" />
      <div className="result-skeleton-card__body">
        <div className="result-skeleton-card__line result-skeleton-card__line--wide" />
        <div className="result-skeleton-card__line" />
      </div>
      <div className="result-skeleton-card__footer">
        <div className="result-skeleton-card__line result-skeleton-card__line--short" />
        <div className="result-skeleton-card__pill" />
      </div>
    </article>
  );
}
