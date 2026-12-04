import { useMemo, useState } from "react";
import type { MediaType } from "../../db/models";
import { mediaTypeIcons } from "./archive-constants";
import {
  workIcon,
  workPickerGroupTitle,
  workPickerMeta,
} from "./entry-view";
import type { ArchiveData } from "./useArchiveData";

/** 屏 45：关联作品选择 / 新建。选已有即回填 workId，新建走 work 表单。 */
export function WorkPicker({
  archive,
  initialQuery,
  workType,
  onPick,
  onCreateWork,
  onClose,
  onNewWork,
}: {
  archive: ArchiveData;
  initialQuery?: string;
  workType?: MediaType;
  onPick: (workId: string, name: string) => void;
  onCreateWork: (name: string) => void;
  onClose: () => void;
  onNewWork: () => void;
}) {
  const [query, setQuery] = useState(initialQuery ?? "");

  const matches = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    const filtered = archive.works.filter((work) =>
      q
        ? `${work.name} ${work.authorOrDirector ?? ""}`
            .toLocaleLowerCase()
            .includes(q)
        : true,
    );
    return workType ? filtered.filter((work) => work.type === workType) : filtered;
  }, [archive.works, query, workType]);

  const activityCount = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of archive.activities) {
      map[item.workId] = (map[item.workId] ?? 0) + 1;
    }
    return map;
  }, [archive.activities]);

  return (
    <div className="entry-overlay" role="dialog" aria-modal="true" aria-label="关联作品">
      <div className="sub-header">
        <button className="sub-header-bk" type="button" aria-label="返回" onClick={onClose}>
          ‹
        </button>
        <h2>关联作品 🔗</h2>
        <button className="sub-header-act" type="button" onClick={onNewWork}>
          ＋ 新建
        </button>
      </div>

      <div className="picker-search">
        <div className="input">🔍　
          <input
            aria-label="搜索作品名"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索作品名…"
          />
        </div>
      </div>

      <div className="blk">
        <span>{workPickerGroupTitle(query)}</span>
      </div>
      <div className="picker-rows">
        {matches.map((work) => (
          <button
            key={work.id}
            type="button"
            className="lrow picker-row"
            onClick={() => onPick(work.id, work.name)}
          >
            <span className="lrow-icon" style={{ background: "var(--grad-cover-dark)", color: "var(--on-primary)" }}>
              {workIcon(work.type) || mediaTypeIcons[work.type]}
            </span>
            <span className="lrow-main">
              <span className="lrow-title">{work.name}</span>
              <span className="lrow-meta">
                {workPickerMeta(work, activityCount[work.id] ?? 0)}
              </span>
            </span>
            <span className="lrow-arrow" aria-hidden="true">›</span>
          </button>
        ))}
        {!matches.length && (
          <p className="tip">没有匹配的作品，可在下方新建同名作品。</p>
        )}
      </div>

      <p className="warn-box">
        💡 作品与行为分离：选择已有作品只是关联，不会重复建档；同一作品可多次观看。
      </p>
      <button
        className="save-btn"
        type="button"
        disabled={!query.trim()}
        onClick={() => onCreateWork(query.trim())}
      >
        ＋ 新建同名作品
      </button>
    </div>
  );
}
