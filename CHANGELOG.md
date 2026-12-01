# Changelog

## 0.1.0

首个可部署版本。

- 从单文件 `code_artifact.html` 迁移到 Astro 7 + Vue 3 islands。
- 根路径 `/` 直接是个人导航面板；公开目录与关于页构建期静态化，0 框架 JS。
- `/app` 导航面板：分类、搜索、置顶、拖拽、三个弹窗、JSON 导入导出、快捷键、亮暗主题。
- `/calendar` 日历：月历、农历、ISO 周数、24 节气、节假日/民俗/纪念日、备忘、近期日程、打印。
- 根路径应用底部品牌/公开目录快捷栏已移除，界面更干净。
- 根路径静态骨架、弹窗动态加载、HTTPS Service Worker 缓存；保留 `bento_startpage_data_v1` 并自动迁移到 schema v2。
- 可选 `/api/state` + Cloudflare KV 云同步（单租户 token）。
- VPS 生产部署：多阶段 Docker 镜像 + 宿主机 nginx + GHCR + GitHub Actions 自动部署。
- Vitest 单元测试与 Playwright E2E；公开页 JS 禁用校验。
- MIT License。
