# 时迹 LifeTrace

时迹是一款移动端优先的本地生活档案 PWA，用于记录娱乐、阅读、专业学习、旅行、关键事件和年度目标。

## 功能

- 🗂️ **档案**：娱乐、阅读、专业学习、旅行，带评分与领域词表
- ⏰ **事件**：记录生活中的重要时刻
- 📊 **年度**：年度目标进度与生成报告
- 👤 **个人中心**：年度总结、IndexedDB 本地备份与恢复（ZIP / JSON）

## 技术栈与文档

React + TypeScript + Vite，数据存于浏览器 IndexedDB，零外部依赖的 PWA。

- **V3.0 规格索引（唯一事实来源）**：[`docs/spec/SPEC_INDEX.md`](docs/spec/SPEC_INDEX.md)
- 视觉规范：[`docs/spec/DESIGN.md`](docs/spec/DESIGN.md) ｜ UI 设计稿 V3.0（48 屏）：[`docs/spec/时迹-LifeTrace-UI设计稿-V3.0.html`](docs/spec/时迹-LifeTrace-UI设计稿-V3.0.html)
- 需求规范：[`docs/spec/时迹-LifeTrace-PRD-V3.0.md`](docs/spec/时迹-LifeTrace-PRD-V3.0.md)
- 增量开发入口：[`docs/spec/时迹-LifeTrace-增量开发Prompt-V3.0.md`](docs/spec/时迹-LifeTrace-增量开发Prompt-V3.0.md) ｜ UI 完整实现专项：[`docs/spec/时迹-LifeTrace-UI完整实现专项-V3.0.md`](docs/spec/时迹-LifeTrace-UI完整实现专项-V3.0.md)
- 历史版本（非事实来源，仅供审计）：[`docs/legacy/LEGACY.md`](docs/legacy/LEGACY.md)
- 架构与数据模型：[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) / [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md)
- 决策记录：[`docs/DECISIONS.md`](docs/DECISIONS.md)
- 测试计划：[`docs/TEST_PLAN.md`](docs/TEST_PLAN.md)

## 本地运行

```powershell
npm install
npm run dev
```

## 检查与测试

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

## GitHub Pages

项目配置使用仓库基础路径 `/LifeTrace/`。推送 `main` 分支后，GitHub Actions 会构建并部署到 Pages。

在仓库 Settings → Pages 中选择 GitHub Actions 为部署来源。仓库名、分支或权限变更时同步更新 `vite.config.ts` 的 `base` 和 PWA manifest 的路径。

## 数据安全

业务数据和图片保存在用户设备 IndexedDB，不会因应用更新自动上传。定期从「我的」页导出 ZIP 完整备份。

## 可访问性

界面文字对比度满足 WCAG AA（正文 / 标签 ≥ 4.5:1），颜色与字号统一通过 `src/styles/tokens.css` 令牌引用；语义 emoji 带 `aria-label`，装饰 emoji 带 `aria-hidden`；动效尊重 `prefers-reduced-motion`。详见 [`docs/spec/DESIGN.md`](docs/spec/DESIGN.md)。
