import { REFLECTION_FIELD_META } from "./report-service";

export type ReflectionDraft = Record<
  (typeof REFLECTION_FIELD_META)[number]["key"],
  string
>;

type Props = {
  year: number;
  draft: ReflectionDraft;
  busy: boolean;
  onChange: (key: keyof ReflectionDraft, value: string) => void;
  onSave: () => void;
  onClose: () => void;
};

/** 屏 25 编辑年度总结：六字段表单 + 手工书写说明 */
export default function ReportReflectionForm({
  year,
  draft,
  busy,
  onChange,
  onSave,
  onClose,
}: Props) {
  return (
    <section
      className="report-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="编辑年度总结"
    >
      <div className="sheet-head">
        <button
          type="button"
          className="sheet-x"
          aria-label="关闭总结表单"
          onClick={onClose}
        >
          ✕
        </button>
        <h1>写给自己 ✍️</h1>
        <p>{year} 年的闪光时刻</p>
      </div>
      <div className="form">
        {REFLECTION_FIELD_META.map((meta) => (
          <div className="field" key={meta.key}>
            <label htmlFor={`reflect-${meta.key}`}>
              {meta.emoji} {meta.label}
            </label>
            <textarea
              id={`reflect-${meta.key}`}
              rows={3}
              value={draft[meta.key]}
              placeholder={meta.placeholder}
              onChange={(event) => onChange(meta.key, event.target.value)}
            />
          </div>
        ))}
        <p className="warn-box">
          ✍️ 第一阶段不接 AI，总结由你亲自书写；统计部分由系统自动生成。
        </p>
        <button
          type="button"
          className="save-btn"
          onClick={onSave}
          disabled={busy}
        >
          {busy ? "保存中…" : "保存总结"}
          <span aria-hidden="true"> ✨</span>
        </button>
      </div>
    </section>
  );
}
