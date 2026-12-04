import { useEffect, useState } from "react";
import { EmptyState } from "../../components/delight/EmptyState";
import { StarRating } from "../../components/delight/StarRating";
import { AttachmentImage } from "../attachments/AttachmentField";
import { cityVisual, formatMonthDay } from "./archive-constants";
import type { ArchiveData } from "./useArchiveData";

function formatDotDate(localDate: string): string {
  return localDate.replaceAll("-", ".");
}

export function ArchiveCityDetail({
  archive,
  cityId,
  onClose,
  onDelete,
}: {
  archive: ArchiveData;
  cityId: string;
  onClose: () => void;
  /** I-06 屏 17：删除城市二次确认入口。 */
  onDelete?: (cityId: string, name: string, visits: number) => void;
}) {
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    void archive.loadCityDetail(cityId);
    return () => archive.clearCityDetail();
    // loadCityDetail / clearCityDetail 为 useCallback 稳定引用
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityId]);

  const detail = archive.cityDetail;
  const visual = cityVisual(detail?.city.name);

  return (
    <section className="archive-city" aria-label="城市旅行详情">
      <header className="sub-header">
        <button
          className="bk"
          type="button"
          onClick={onClose}
          aria-label="返回旅行足迹"
        >
          ‹
        </button>
        <h2>
          {detail?.city.name ?? "城市详情"} {visual.icon}
        </h2>
        <button
          className="sub-header-act"
          type="button"
          onClick={() => setEditing((value) => !value)}
        >
          {editing ? "收起" : "编辑"}
        </button>
      </header>

      {!detail ? (
        <p className="archive-loading" role="status">
          正在整理这段旅程…
        </p>
      ) : (
        <>
          <div className="detail-cover">
            <span className="detail-cover-emoji" aria-hidden="true">
              {visual.icon}
            </span>
          </div>

          {editing && (
            <form
              className="archive-inline-form city-edit-form"
              onSubmit={(event) =>
                void archive
                  .submitCityEdit(event, detail.city.id)
                  .then(() => setEditing(false))
              }
            >
              <strong>编辑城市</strong>
              <input
                name="name"
                aria-label="城市名称"
                defaultValue={detail.city.name}
                required
              />
              <input
                name="region"
                aria-label="地区"
                placeholder="省 / 州（可选）"
                defaultValue={detail.city.region}
              />
              <input
                name="country"
                aria-label="国家"
                placeholder="国家（可选）"
                defaultValue={detail.city.country}
              />
          <button
            className="secondary-button"
            type="submit"
            disabled={archive.busy}
          >
            保存城市
          </button>
          {onDelete && (
            <button
              className="danger-btn"
              type="button"
              onClick={() =>
                onDelete(detail.city.id, detail.city.name, detail.visitCount)
              }
            >
              🗑 删除这座城市
            </button>
          )}
        </form>
      )}

          <div className="blk">
            <span>到访 {detail.visitCount} 次</span>
            <span>
              {detail.placeCount} 个地方
              {detail.photoCount ? ` · ${detail.photoCount} 张照片` : ""}
            </span>
          </div>

          {detail.visits.length ? (
            <div className="timeline">
              {detail.visits.map((visit) => (
                <div className="tl-item" key={visit.travelId}>
                  <div className="tl-dot" aria-hidden="true">
                    ✓
                  </div>
                  <div className="tl-content">
                    <div className="tl-title">
                      {formatDotDate(visit.visitDate)}
                      {visit.name ? ` · ${visit.name}` : ""}
                      {visit.placeNames.length
                        ? ` · ${visit.placeNames.join(" + ")}`
                        : ""}
                    </div>
                    <div className="tl-meta">
                      {visit.companionText
                        ? `同行：${visit.companionText}`
                        : visit.companionNames.length
                          ? `同行：${visit.companionNames.join("、")}`
                          : "同行人未填写"}
                      {visit.photoCount ? ` · ${visit.photoCount} 张照片` : ""}
                      {` · ${visit.scope === "local" ? "本地" : "外地"}`}
                    </div>
                    {visit.rating ? <StarRating value={visit.rating} /> : null}
                    {visit.hotelNames.length ? (
                      <div className="tl-meta">
                        酒店：{visit.hotelNames.join("、")}
                      </div>
                    ) : null}
                    {visit.parking ? (
                      <div className="tl-meta">停车：{visit.parking}</div>
                    ) : null}
                    {visit.review ? (
                      <div className="tl-meta">{visit.review}</div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              variant="empty"
              size="sm"
              title="还没有到访记录"
              description="记录旅程时填写这座城市，就会出现在这里。"
              className="archive-empty"
            />
          )}

          <div className="blk">
            <span>去过的地方</span>
            <span>{detail.placeCount} 处</span>
          </div>
          {detail.places.length ? (
            <div className="photo-grid">
              {detail.places.map((place) => (
                <div className="photo-cell" key={place.id} title={place.name}>
                  <span aria-hidden="true">{place.category ? "🏞️" : "📍"}</span>
                  <span className="photo-cell-label">{place.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="tip">
              还没有登记这座城市的景点，可在记一笔或旅程编辑中直接填写。
            </p>
          )}

          {detail.photoIds.length > 0 && (
            <>
              <div className="blk">
                <span>旅途照片</span>
                <span>{detail.photoCount} 张</span>
              </div>
              <div className="photo-grid">
                {detail.photoIds.map((id, index) => (
                  <div className="photo-cell photo-cell-photo" key={id}>
                    <AttachmentImage
                      id={id}
                      name={`${detail.city.name} 旅途照片 ${index + 1}`}
                      className="photo-cell-image"
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          <p className="tip">
            最近一次到访 {formatMonthDay(detail.visits[0]?.visitDate)} · 数据全部保存在本机
          </p>

        </>
      )}
    </section>
  );
}
