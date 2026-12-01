# 时迹 LifeTrace

时迹是一款移动端优先的本地生活档案 PWA，用于记录影音、阅读、专业学习、旅行、关键事件和年度目标。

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
