type StarRatingProps = {
  value: number;
  max?: number;
  animate?: boolean;
};

export function StarRating({ value, max = 5, animate = false }: StarRatingProps) {
  const clamped = Math.max(0, Math.min(max, Math.round(value)));
  return (
    <span className="star-rating" aria-label={`评分 ${clamped} / ${max}`}>
      {Array.from({ length: max }, (_, index) => {
        const active = index < clamped;
        return (
          <span
            key={index}
            className={`star${active ? " is-active" : ""}`}
            style={
              animate && active ? { animationDelay: `${index * 100}ms` } : undefined
            }
            aria-hidden="true"
          >
            ★
          </span>
        );
      })}
    </span>
  );
}
