# 时迹 LifeTrace

移动端优先的本地生活档案 PWA，用来记录娱乐、阅读、专业学习、旅行、关键事件与年度目标。所有业务数据和图片都保存在浏览器的 IndexedDB 中，不依赖后端服务。

当前状态：**V3.0.2 功能与视觉打磨完成**（I-00 ~ I-09 全部闭环，48 屏双模式验收通过），已纳入年度统计明细卡与迷你图表、目标手动补录、知识内容类型、酒店统计与白色卡片渐变等最新规则。

## 在线地址

**[https://1024robotsh.github.io/LifeTrace/](https://1024robotsh.github.io/LifeTrace/)**

线上版本由 `main` 分支通过 GitHub Actions 自动发布到 GitHub Pages。线上地址与 `localhost` 属于不同来源，IndexedDB 数据互不相通；迁移数据时请使用 ZIP 完整备份与恢复。

## 功能

- 🗂️ **档案**：娱乐 / 书籍 / 知识 / 旅行四类快捷录入；最近记录支持「全部 / 娱乐 / 阅读 / 旅行」筛选并展示最近 5 条
- 🎬 **娱乐与阅读**：名称直填与已有作品复用、半星评分、点评和图片；阅读聚合已读完书籍及已掌握 / 需复习知识，列表统一展示封面、作者、时间、评分与操作
- 🧠 **知识**：名称、内容类型（专业书籍 / 网站 / 视频 / 其他）、领域、作者、完成日期、平台、链接、评分、点评与图片；所有领域及 emoji 均可编辑或删除，作者输入与日期字段隔离
- ✈️ **旅行**：城市、动态多景点 / 多酒店、日期区间、城市半星评分、停车、自由文本同行人、点评与图片；新城市和景点自动建档，酒店按名称去重计入年度统计
- ⏰ **事件**：自定义周期事件、发生记录、逾期 / 即将到期分组；任意未删除旅行都会按最近结束日期更新「上次旅行」，无需指定同行人
- 📊 **年度与报告**：年度目标与进度、手动 / 混合补录、年份切换；「阅读与专业知识 / 娱乐作品 / 旅行足迹」明细卡与迷你图表两页共用；年度报告生成 / 预览 / 快照 / 导出 / 打印
- 🎨 **界面**：白色卡片统一极淡暖色渐变，打印保持纯白；头像直接融入渐变 Hero，卡片间距与字号层级统一
- 👤 **我的与系统**：ZIP 完整备份与恢复、JSON 导出、附件与存储管理、领域词表、提醒偏好、关于、清空数据
- ✨ **全局反馈**：集中式保存成功卡片、空状态、HEIC 解码失败与配额超限降级弹窗、庆祝动效

## 技术栈

React 19 + TypeScript + Vite 8 + Tailwind 3 + Dexie（IndexedDB）+ React Router 7 + JSZip，PWA 由 `vite-plugin-pwa` 生成。年度统计图表使用内联 HTML/CSS 绘制，未引入额外图表运行时依赖。视觉令牌集中在 `src/styles/tokens.css`，禁止硬编码色值。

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

当前回归覆盖 **36 个测试文件 / 312 项测试**，包括令牌一致性、结构件守卫、覆盖层导航、数据服务、页面行为、旅行规则与旧事件兼容。测试使用 Vitest + jsdom + fake-indexeddb，无需浏览器即可运行。`npm run test:watch` 进入监听模式。

## 验收与证据

- [`docs/验收汇总报告.md`](docs/验收汇总报告.md)：V3.0 各轮验收结论的唯一汇总，含 48 屏几何数据、TC-57 / TC-58 结果与最终裁决。
- `.screenshots/i09-final/`：48 屏 × 桌面 / 移动双模式共 96 张终版截图。
- `.screenshots/` 根目录另存 3 张 UI 修复对照图（图标居中、设置分组边距、设置项内边距）。

分轮报告、过程核对表与临时采集产物已清理，历史脉络见 [`docs/DEVELOPMENT_LOG.md`](docs/DEVELOPMENT_LOG.md)。

## 文档

- **V3.0 规格索引（唯一事实来源）**：[`docs/spec/SPEC_INDEX.md`](docs/spec/SPEC_INDEX.md)
- 视觉规范：[`docs/spec/DESIGN.md`](docs/spec/DESIGN.md) ｜ UI 设计稿 V3.0（48 屏）：[`docs/spec/时迹-LifeTrace-UI设计稿-V3.0.html`](docs/spec/时迹-LifeTrace-UI设计稿-V3.0.html)
- 需求规范（V3.0.1 功能校准）：[`docs/spec/时迹-LifeTrace-PRD-V3.0.md`](docs/spec/时迹-LifeTrace-PRD-V3.0.md)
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
