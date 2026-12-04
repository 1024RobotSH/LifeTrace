/** 可交互星级：5 颗星，左右半区分别选半星 / 整星，再点一次同值清空。 */
export function StarPicker({
  value,
  onChange,
  name = "评分 ⭐",
}: {
  value: number;
  onChange: (value: number) => void;
  name?: string;
}) {
  function pick(next: number) {
    onChange(value === next ? 0 : next);
  }

  return (
    <div className="star-row" role="group" aria-label={name}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span className="star-cell" key={star}>
          <span className={value >= star ? "star" : "star off"} aria-hidden="true">
            ★
          </span>
          {value >= star - 0.5 && value < star && (
            <span className="star star-half" aria-hidden="true">
              ★
            </span>
          )}
          <button
            type="button"
            className="star-hit left"
            aria-label={`${star - 0.5} 星`}
            aria-pressed={value === star - 0.5}
            onClick={() => pick(star - 0.5)}
          />
          <button
            type="button"
            className="star-hit right"
            aria-label={`${star} 星`}
            aria-pressed={value === star}
            onClick={() => pick(star)}
          />
        </span>
      ))}
    </div>
  );
}
