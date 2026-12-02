import { useCallback, useEffect, useState, type FormEvent } from "react";
import { DelightToast } from "../../components/delight/DelightToast";
import { db } from "../../db/database";
import {
  DEFAULT_KNOWLEDGE_DOMAINS,
  createKnowledgeService,
} from "./knowledge-service";

const knowledgeService = createKnowledgeService(db);
const defaultDomains = new Set<string>(DEFAULT_KNOWLEDGE_DOMAINS);

export default function KnowledgeDomainSettings() {
  const [domains, setDomains] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = useCallback(async () => {
    try {
      setDomains(await knowledgeService.getDomains());
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "领域词表暂时没读出来呢，稍后再试试～",
      );
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  async function addDomain(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setNotice("");
    try {
      await knowledgeService.addDomain(String(data.get("domain") ?? ""));
      form.reset();
      setNotice("自定义领域已保存，可在学习记录中选择。");
      await reload();
    } catch (addError) {
      setError(
        addError instanceof Error ? addError.message : "这个领域没能加上呢，再试一次吧～",
      );
    }
  }

  return (
    <>
      {error && (
        <p className="archive-message error" role="alert">
          {error}
        </p>
      )}
      <details className="profile-setting-card knowledge-domain-settings">
        <summary className="profile-setting-summary">
          <span className="profile-setting-icon domains" aria-hidden="true">
            🏷️
          </span>
          <span className="profile-setting-copy">
            <strong>领域词表</strong>
            <small>管理专业知识分类</small>
          </span>
          <span className="profile-setting-chevron" aria-hidden="true">
            ›
          </span>
        </summary>
        <div className="profile-setting-content archive-section-content">
          <p>管理学习档案中可选的领域词表。系统默认领域不可删除。</p>
          <DelightToast message={notice} onDone={() => setNotice("")} />
          <form className="archive-inline-form" onSubmit={addDomain}>
            <label htmlFor="profile-custom-domain">添加自定义领域</label>
            <input
              id="profile-custom-domain"
              name="domain"
              required
              placeholder="例如：计算机视觉"
            />
            <button className="secondary-button" type="submit">
              添加
            </button>
          </form>
          <ul className="domain-chip-list">
            {domains.map((domain) => (
              <li key={domain}>
                <span>{domain}</span>
                {defaultDomains.has(domain) && <small>默认</small>}
              </li>
            ))}
          </ul>
        </div>
      </details>
    </>
  );
}
