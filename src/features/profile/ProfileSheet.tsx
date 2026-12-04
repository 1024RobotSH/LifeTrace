import type { ReactNode } from "react";

type ProfileSheetProps = {
  title: string;
  onBack: () => void;
  action?: ReactNode;
  children: ReactNode;
};

/** I-07 二级页骨架：§7.2 #5 `.sub-header`（返回 + 标题 + 操作文字）。 */
export function ProfileSheet({ title, onBack, action, children }: ProfileSheetProps) {
  return (
    <div className="profile-sheet">
      <header className="sub-header">
        <button
          type="button"
          className="bk"
          aria-label="返回我的"
          onClick={onBack}
        >
          ‹
        </button>
        <h2>{title}</h2>
        {action}
      </header>
      <div className="profile-sheet-body">{children}</div>
    </div>
  );
}

export function SheetNotice({
  message,
  tone = "hint",
}: {
  message: string;
  tone?: "hint" | "warn" | "error";
}) {
  if (!message) return null;
  return (
    <p
      className={
        tone === "error"
          ? "warn-box error"
          : tone === "warn"
            ? "warn-box"
            : "profile-sheet-hint"
      }
      role={tone === "error" ? "alert" : undefined}
    >
      {message}
    </p>
  );
}
