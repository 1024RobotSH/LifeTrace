# 时迹 LifeTrace

时迹是一款移动端优先的本地生活档案 PWA，用于记录娱乐、阅读、专业学习、旅行、关键事件和年度目标。

## 功能

- 🗂️ **档案**：娱乐、阅读、专业学习、旅行，带评分与领域词表
- ⏰ **关键事件**：记录生活中的重要时刻
- 📊 **年度考核**：年度目标进度与生成报告
- 👤 **个人中心**：年度总结、IndexedDB 本地备份与恢复（ZIP / JSON）

## 技术栈与文档

React + TypeScript + Vite，数据存于浏览器 IndexedDB，零外部依赖的 PWA。

- UI 页面、布局与视觉规范：[`docs/UI/时迹-LifeTrace-UI设计稿-v1.0.html`](docs/UI/时迹-LifeTrace-UI设计稿-v1.0.html)
- 需求与情感化规范：[`docs/PRD.md`](docs/PRD.md)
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

界面文字对比度满足 WCAG AA（正文 / 标签 ≥ 4.5:1），颜色与字号统一通过 `src/styles/tokens.css` 令牌引用；语义 emoji 带 `aria-label`，装饰 emoji 带 `aria-hidden`；动效尊重 `prefers-reduced-motion`。详见 [`docs/DESIGN.md`](docs/DESIGN.md)。
