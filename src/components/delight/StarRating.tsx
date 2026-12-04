type StarRatingProps = {
  value: number;
  max?: number;
  animate?: boolean;
};

/** 只读星级展示：支持半星（按像素裁切填充）。 */
export function StarRating({ value, max = 5, animate = false }: StarRatingProps) {
  const clamped = Math.max(0, Math.min(max, value));
  return (
    <span className="star-rating" aria-label={`评分 ${clamped} / ${max}`}>
      {Array.from({ length: max }, (_, index) => {
        const fill = Math.max(0, Math.min(1, clamped - index));
        return (
          <span key={index} className="star-slot" aria-hidden="true">
            <span className="star">★</span>
            {fill > 0 && (
              <span
                className="star is-active is-overlay"
                style={{
                  width: `${fill * 100}%`,
                  animationDelay: animate ? `${index * 100}ms` : undefined,
                }}
              >
                ★
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
