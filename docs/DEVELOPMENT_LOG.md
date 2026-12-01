# 开发日志

## Phase 0

- 创建 React + TypeScript + Vite 工程骨架。
- 建立 Tailwind、视觉令牌、PWA、Dexie、Vitest 和 GitHub Actions 基础配置。
- 建立五个主导航页面骨架和「我的」个人中心入口。
- 建立 emotion、delight、数据库、文档和测试目录。
- 已通过：TypeScript 类型检查、ESLint、Vitest（2 项）和生产构建。
- 已生成 PWA manifest 与 Service Worker 资源。
- 已完成本地 SVG 应用图标占位和空状态插画占位。
- 修复 GitHub Actions `npm ci` 失败：移除失效的 OXLint 模板残留，重建 npm 官方注册表 lockfile，并将部署 Node.js 升级到 22。

## Phase 1

- 定义所有 PRD 核心实体与实体关系类型。
- 将 Dexie schema 从 v1 升级到 v2，保留 v1 `appSettings` 数据。
- 增加统一软删除 Repository、30 天清理和孤立附件回收。
- 增加 UUID、本地日期与字段校验工具。
- 验证迁移、本地持久化、软删除，以及 TC-01～TC-03 的基础存储行为。
- 已通过：干净依赖安装、类型检查、ESLint、10 项自动化测试和生产构建。

## Phase 2

- 新增影音、知识与旅行领域服务，覆盖作品去重、行为状态机和进度语义、知识领域词表、复用旅行实体及年度统计规则。
- 将 Archive 页面接入本地 Dexie 数据，提供列表、搜索、筛选、录入、编辑、删除及关联管理。
- 在个人中心加入知识领域词表管理；补充档案服务和页面导航测试。
- 已通过：类型检查、ESLint、4 个测试文件共 15 项测试、生产构建及 PWA 资源生成。
