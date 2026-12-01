# 开发日志

## Phase 0

- 创建 React + TypeScript + Vite 工程骨架。
- 建立 Tailwind、视觉令牌、PWA、Dexie、Vitest 和 GitHub Actions 基础配置。
- 建立五个主导航页面骨架和「我的」个人中心入口。
- 建立 emotion、delight、数据库、文档和测试目录。
- 已通过：TypeScript 类型检查、ESLint、Vitest（2 项）和生产构建。
- 已生成 PWA manifest 与 Service Worker 资源。
- 修复 GitHub Actions `npm ci` 失败：移除失效的 OXLint 模板残留，重建 npm 官方注册表 lockfile，并将部署 Node.js 升级到 22。
- 已完成本地 SVG 应用图标占位和空状态插画占位。
