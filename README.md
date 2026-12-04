# 时迹 LifeTrace

移动端优先的本地生活档案 PWA，用来记录娱乐、阅读、专业学习、旅行、关键事件与年度目标。所有业务数据和图片都保存在浏览器的 IndexedDB 中，不依赖后端服务。

当前状态：**V3.0 UI 全量实现完成**（I-00 ~ I-09 全部闭环，48 屏双模式验收通过）。

## 功能

- 🗂️ **档案**：影音 / 书籍 / 知识 / 旅行四类录入与详情，评分、领域词表、城市与景点到访、搜索历史
- ⏰ **事件**：自定义周期事件、发生记录、按逾期 / 即将到期分组、自动事件、删除二次确认
- 📊 **年度与报告**：年度目标与进度、年份切换、年度报告生成 / 预览 / 快照 / 导出
- 👤 **我的与系统**：ZIP 完整备份与恢复、JSON 导出、附件与存储管理、领域词表、提醒偏好、关于、清空数据
- ✨ **全局反馈**：保存成功提示、空状态、HEIC 解码失败与配额超限降级弹窗、庆祝动效

## 技术栈

React 19 + TypeScript + Vite 8 + Tailwind 3 + Dexie（IndexedDB）+ React Router 7 + Recharts + JSZip，PWA 由 `vite-plugin-pwa` 生成。视觉令牌集中在 `src/styles/tokens.css`，禁止硬编码色值。

要求 Node.js 22（与 GitHub Actions 一致）。

## 本地运行

```powershell
npm install
npm run dev
```

生产构建与本地预览：

```powershell
npm run build
npm run preview
```

预览地址为 `http://localhost:4173/LifeTrace/`（仓库基础路径固定为 `/LifeTrace/`）。

## 检查与测试

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

四件套当前全绿：**36 个测试文件 / 280 项测试**，覆盖令牌一致性、结构件守卫、覆盖层导航、数据服务与页面行为。测试使用 Vitest + jsdom + fake-indexeddb，无需浏览器即可运行。`npm run test:watch` 进入监听模式。

## 验收与证据

- [`docs/验收汇总报告.md`](docs/验收汇总报告.md)：V3.0 各轮验收结论的唯一汇总，含 48 屏几何数据、TC-57 / TC-58 结果与最终裁决。
- `.screenshots/i09-final/`：48 屏 × 桌面 / 移动双模式共 96 张终版截图。
- `.screenshots/` 根目录另存 3 张 UI 修复对照图（图标居中、设置分组边距、设置项内边距）。

分轮报告、过程核对表与临时采集产物已清理，历史脉络见 [`docs/DEVELOPMENT_LOG.md`](docs/DEVELOPMENT_LOG.md)。

## 文档

- **V3.0 规格索引（唯一事实来源）**：[`docs/spec/SPEC_INDEX.md`](docs/spec/SPEC_INDEX.md)
- 视觉规范：[`docs/spec/DESIGN.md`](docs/spec/DESIGN.md) ｜ UI 设计稿 V3.0（48 屏）：[`docs/spec/时迹-LifeTrace-UI设计稿-V3.0.html`](docs/spec/时迹-LifeTrace-UI设计稿-V3.0.html)
- 需求规范：[`docs/spec/时迹-LifeTrace-PRD-V3.0.md`](docs/spec/时迹-LifeTrace-PRD-V3.0.md)
- 增量开发入口：[`docs/spec/时迹-LifeTrace-增量开发Prompt-V3.0.md`](docs/spec/时迹-LifeTrace-增量开发Prompt-V3.0.md) ｜ UI 完整实现专项：[`docs/spec/时迹-LifeTrace-UI完整实现专项-V3.0.md`](docs/spec/时迹-LifeTrace-UI完整实现专项-V3.0.md)
- 架构与数据模型：[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) / [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md)
- 测试计划：[`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) ｜ 决策记录：[`docs/DECISIONS.md`](docs/DECISIONS.md) ｜ 已知限制：[`docs/KNOWN_LIMITS.md`](docs/KNOWN_LIMITS.md)
- 用户指南：[`docs/USER_GUIDE.md`](docs/USER_GUIDE.md) ｜ iPhone 测试清单：[`docs/IPHONE_TEST_CHECKLIST.md`](docs/IPHONE_TEST_CHECKLIST.md)
- 历史版本（非事实来源，仅供审计）：[`docs/legacy/LEGACY.md`](docs/legacy/LEGACY.md)

## GitHub Pages 部署

`.github/workflows/deploy.yml` 在推送 `main` 分支或手动触发 `workflow_dispatch` 时执行：安装依赖 → typecheck → lint → test → build → 上传 `dist` → 部署 Pages。

仓库 Settings → Pages 的部署来源需选择 **GitHub Actions**。仓库名、分支或权限变更时，同步更新 `vite.config.ts` 的 `base` 与 PWA manifest 路径。

## 数据安全

业务数据和图片保存在用户设备的 IndexedDB，不会因应用更新自动上传。定期从「我的」页导出 ZIP 完整备份；设备清理或浏览器数据清理会丢失本地数据。

## 可访问性

界面文字对比度满足 WCAG AA（正文 / 标签 ≥ 4.5:1），颜色与字号统一通过 `src/styles/tokens.css` 令牌引用；语义 emoji 带 `aria-label`，装饰 emoji 带 `aria-hidden`；动效尊重 `prefers-reduced-motion`。详见 [`docs/spec/DESIGN.md`](docs/spec/DESIGN.md)。
