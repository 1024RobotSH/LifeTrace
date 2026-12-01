import { emojiMap, type EmojiKey } from "../../emotion";

type EmojiBadgeProps = {
  name: EmojiKey;
  decorative?: boolean;
  className?: string;
};

export function EmojiBadge({
  name,
  decorative = false,
  className,
}: EmojiBadgeProps) {
  const item = emojiMap[name];
  return (
    <span
      className={className}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : item.label}
      aria-hidden={decorative || undefined}
    >
      {item.emoji}
    </span>
  );
}
