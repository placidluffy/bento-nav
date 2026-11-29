# 贡献指南

感谢你愿意改进 Bento Nav。这个项目优先保证：**公开页快、数据结构稳、个人数据不丢**。

## 环境

- Node.js ≥ 22.23（推荐 24 LTS）
- pnpm（`corepack enable` 或安装 pnpm 11+）

```bash
pnpm install
pnpm dev
```

## 开发流程

1. Fork 并新建分支，例如 `feat/search-shortcut`。
2. 修改后至少运行：

```bash
pnpm check
pnpm lint
pnpm test
pnpm build
```

3. 涉及交互/SEO 的改动，再运行：

```bash
pnpm test:e2e
```

> E2E 默认使用 Playwright 的 Chromium。首次运行：`pnpm exec playwright install chromium`。
> 本地想复用系统 Chrome：`PLAYWRIGHT_CHANNEL=chrome pnpm test:e2e`。

4. 提交 PR，说明动机、行为变化与验证方式；UI 改动请附截图（亮/暗、移动端更好）。

## 公开目录

`data/curated-links.json` 是公开目录的唯一来源，也是应用的默认数据。新增条目时：

- `id` 保持稳定、唯一；
- `categoryId` 必须指向已有分类；
- 描述写清楚用途，避免只写“好用”这类空话；
- 不要收录盗版、侵权或需要绕过访问控制的站点。

## 代码约定

- 使用 TypeScript；公开页组件不要引入 `client:*`，避免破坏 0 框架 JS。
- 数据读写走 `src/lib/schema.ts` 与 `src/lib/storage/`，不要绕过迁移/校验直接写 localStorage。
- 应用页只加载必要依赖；拖拽、弹窗等重逻辑按需加载。
- 新增环境变量必须在 `.env.example` 与 README 中说明。

## 提交信息

建议使用 Conventional Commits：

```text
feat: add keyboard shortcut for calendar
fix: keep pending save on page hide
docs: clarify GitHub Pages base path
```

## 行为准则

参与本项目即表示同意遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。请保持友善、就事论事。
