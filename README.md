# Bento Nav

> 极简、可自托管、可开源的导航起始页。打开根路径就是导航面板，公开目录 0 框架 JS，个人数据本地优先。

[![CI](https://github.com/placidluffy/bento-nav/actions/workflows/ci.yml/badge.svg)](https://github.com/placidluffy/bento-nav/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Astro](https://img.shields.io/badge/Astro-7-FF5D01?logo=astro&logoColor=white)](https://astro.build)
[![Vue](https://img.shields.io/badge/Vue-3-42B883?logo=vue.js&logoColor=white)](https://vuejs.org)

Bento Nav 把每天会打开的站点、日程和备忘收进一个安静的起始页。它从一份单文件 HTML 起步，现在拆成了可维护的 Astro + Vue 工程：

- **应用层**（`/`、`/calendar`；`/app` 自动跳转到 `/`）：Vue 3 island，`client:only` 挂载；根路径直接是导航面板，首屏有静态骨架，JS 只加载应用需要的部分。
- **公开层**（`/explore/**`、`/about`）：构建期生成纯 HTML，**0 框架 JS**，保留给公开目录与 SEO。
- **数据层**：默认使用浏览器 localStorage，不需要账号和数据库；开启 `PUBLIC_SYNC_MODE=remote` 后可接 Cloudflare KV 做多设备同步。

## 截图

| 浅色                                            | 深色                                           |
| ----------------------------------------------- | ---------------------------------------------- |
| ![浅色导航面板](docs/screenshots/app-light.png) | ![深色导航面板](docs/screenshots/app-dark.png) |

| 公开目录                                  | 日历与备忘                             |
| ----------------------------------------- | -------------------------------------- |
| ![公开目录](docs/screenshots/explore.png) | ![日历](docs/screenshots/calendar.png) |

移动端： [导航面板](docs/screenshots/app-mobile.png)

## 功能

- 分类、搜索、置顶、拖拽排序、编辑模式、JSON 导入导出。
- 默认搜索引擎切换，`Cmd/Ctrl + K`、`/`、`Esc`、`1–9` 快捷键。
- 日历：月历、农历、ISO 周数、**24 节气与节假日/民俗/纪念日**、当日备忘、近期日程、打印。
- 日历格子和当日详情会高亮节日/节气，并在月视图底部汇总「本月节日与节气」。
- 亮/暗主题，跟随系统；公开目录也支持无 JS 主题初始化。
- 旧版 `bento_startpage_data_v1` 数据自动迁移；导入前做结构校验，非法数据不覆盖当前内容。
- 公开目录由 `data/curated-links.json` 驱动，可被搜索引擎收录；`/`、`/app`、`/calendar` 标记 noindex。

## 性能策略

- **根路径有静态骨架**：不依赖 JS 先画出头部、搜索框、置顶与卡片网格，Vue 应用挂载后再替换，避免白屏。
- **弹窗按需加载**：书签、文件夹、配置三个弹窗都是动态 `import()`，首屏只加载 Dashboard 本身。
- **应用代码分割**：日历独立 chunk；应用初始 JS 约 60KB gzip，打开后再按操作加载弹窗代码。
- **公开目录零框架 JS**：`/explore/**`、`/about` 不加载 Vue，适合搜索引擎与低带宽访问。
- **重复打开走缓存**：HTTPS 部署时自动注册 Service Worker，`_astro/` 哈希资源 cache-first，HTML network-first；普通浏览器 HTTP 缓存同样生效。
- **字体与图标本地化**：不使用 Tailwind / Lucide / Google Fonts CDN；中文走系统字体，只加载拉丁字形。

## 技术栈

| 层     | 选择                                                       |
| ------ | ---------------------------------------------------------- |
| 静态站 | Astro 7（`output: 'static'`）                              |
| 交互岛 | Vue 3 + TypeScript                                         |
| 样式   | Tailwind CSS v4（`@tailwindcss/vite`）                     |
| 校验   | valibot                                                    |
| 图标   | @lucide/vue（按需导入）                                    |
| 字体   | Fontsource 自托管 Inter / JetBrains Mono（中文走系统字体） |
| 测试   | Vitest + Playwright                                        |

## 快速开始

要求：Node.js ≥ 22.23（推荐 24 LTS）、pnpm。

```bash
pnpm install
pnpm dev          # http://localhost:4321
pnpm build        # 静态产物 dist/
pnpm preview      # 预览构建结果
```

打开 `http://localhost:4321/` 就是导航面板（首屏静态骨架 + 按需加载的 Vue 应用）。公开目录在构建期生成；首次打开会使用 `data/curated-links.json` 作为默认导航数据。

### 常用脚本

| 命令                | 作用                                        |
| ------------------- | ------------------------------------------- |
| `pnpm dev`          | 本地开发                                    |
| `pnpm build`        | 静态构建（默认 local 模式）                 |
| `pnpm build:remote` | 远程模式构建（Node adapter，需 SYNC_TOKEN） |
| `pnpm preview`      | 预览 `dist/`                                |
| `pnpm check`        | `astro check` 类型检查                      |
| `pnpm lint`         | Prettier 格式检查                           |
| `pnpm test`         | Vitest 单元测试                             |
| `pnpm test:e2e`     | Playwright E2E（先 `pnpm build`）           |

## 目录结构

```text
data/curated-links.json          # 公开目录 + 默认导航数据
Dockerfile  docker-compose.yml   # VPS 镜像与生产 compose
deploy/                          # nginx、VPS 部署脚本与 runbook
src/pages/                       # Astro 路由（公开页 + 应用壳）
src/components/public/           # 零 JS 公开卡片
src/components/app/              # Vue 岛：导航面板、日历、弹窗
src/stores/                      # reactive 单例：nav / calendar / theme / sync / ui
src/lib/                         # schema、迁移、日期、搜索、存储适配器
server/api/state.ts              # 可选同步接口（仅 remote 构建注入）
src/styles/main.css              # Tailwind v4 设计 token
tests/unit/  tests/e2e/          # 单元与端到端测试
legacy/startpage-v1.html         # 迁移前单文件，仅对照，不参与构建
```

## 公开目录与 SEO

- `/explore`：分类目录；`/explore/[category]`：分类详情；`/about`：部署与项目说明。
- 公开页无 `client:*`，Astro 只输出 HTML；`curl` 或禁用 JS 都能看到正文。
- 根路径 `/` 是个人应用，`noindex`；`@astrojs/sitemap` 只收录公开目录与 about，`robots.txt` 同样排除 `/`、`/app`、`/calendar`、`/api`。
- 修改公开目录：编辑 `data/curated-links.json` 并提交 PR。个人在应用内添加的书签不会进入公开目录。
- 生产构建务必设置 `PUBLIC_SITE_URL`，否则 canonical / sitemap 会指向 localhost。

## 部署

### 纯静态（默认，推荐先走这条）

```bash
PUBLIC_SITE_URL=https://nav.example.com pnpm build
# 将 dist/ 上传到 Cloudflare Pages / Netlify / 任意静态托管
```

GitHub Pages 项目页需要子路径：

```bash
PUBLIC_SITE_URL=https://<user>.github.io \
PUBLIC_BASE_PATH=/<repo>/ \
pnpm build
```

> 仓库自带的 `deploy-pages.yml` 会自动处理项目页的 base 与站点 URL。

| 变量               | 说明                                                            |
| ------------------ | --------------------------------------------------------------- |
| `PUBLIC_SITE_URL`  | 线上完整域名，用于 canonical / sitemap / OG，生产必填。         |
| `PUBLIC_BASE_PATH` | GitHub Pages 项目页子路径，如 `/bento-nav/`；自定义域名用 `/`。 |

### VPS + Docker + GitHub Actions（推荐生产）

当前仓库已包含 Docker 部署链路：

- `Dockerfile`：Node 构建 → nginx 运行，镜像内只有静态文件。
- `docker-compose.yml`：VPS 只 pull `ghcr.io/placidluffy/bento-nav`，绑定 `127.0.0.1:8080`。
- `deploy/nginx.conf`：容器内静态缓存、gzip、安全头。
- `deploy/nginx-host.conf.example`：宿主机 nginx TLS + 反代示例。
- `.github/workflows/ci.yml`：`main` push 后测试 → 构建推送 GHCR → SSH 到 VPS 部署。

首次部署、GitHub Secrets、GHCR 可见性、nginx/certbot 配置见 [deploy/README.md](deploy/README.md)。

需要配置的 GitHub 仓库变量/密钥：

| 类型     | 名称                                                                 |
| -------- | -------------------------------------------------------------------- |
| Variable | `PUBLIC_SITE_URL`（如 `https://nav.example.com`）                    |
| Secret   | `VPS_HOST`、`VPS_USER`、`VPS_PORT`、`VPS_SSH_KEY`、`VPS_KNOWN_HOSTS` |

宿主机 nginx 只需配置一次：

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

之后日常发布：

```bash
git push origin main
```

Actions 会自动完成测试、镜像、VPS 拉取与健康检查。

### 可选云同步

云同步使用 `GET/PUT /api/state/`，默认关闭；纯静态构建不会注入该路由，也不会请求网络。

仓库内置 `@astrojs/node` standalone adapter，方便先在本机验证；生产环境建议换成 Cloudflare adapter + KV。

**本地验证（Node）：**

```bash
PUBLIC_SYNC_MODE=remote \
SYNC_TOKEN=dev-token \
PUBLIC_SITE_URL=http://127.0.0.1:4322 \
pnpm build

PORT=4322 SYNC_TOKEN=dev-token node dist/server/entry.mjs
```

打开 `http://127.0.0.1:4322/`，在右上角「配置」填入 `dev-token`。Node 模式默认使用进程内存存储，重启进程会丢失云端数据，只适合作验证。

**生产环境（Cloudflare KV）：**

1. 安装 `pnpm add -D @astrojs/cloudflare wrangler`。
2. 把 `astro.config.mjs` 里的 `node({ mode: 'standalone' })` 换成 `cloudflare()`（仍按 `PUBLIC_SYNC_MODE` 条件启用）。
3. 在 `wrangler.toml` 绑定 KV：

```toml
name = "bento-nav"
compatibility_date = "2026-11-01"

[[kv_namespaces]]
binding = "NAV_KV"
id = "<your-kv-id>"
```

4. 设置环境变量：

| 变量                      | 说明                                    |
| ------------------------- | --------------------------------------- |
| `PUBLIC_SYNC_MODE=remote` | 启用 `/api/state/` 与客户端同步         |
| `SYNC_TOKEN`              | 服务端校验的 Bearer token，不要提交仓库 |
| `PUBLIC_API_BASE`         | 前后端分离时的 API 根地址；同源可留空   |
| `SYNC_ALLOWED_ORIGIN`     | 可选，跨域时限制来源                    |

5. 部署后打开应用右上角「配置」，填入同一个令牌；数据会先写本地，再在后台防抖推送。冲突时不会静默覆盖，会提示选择云端或本地。

> 安全边界：这是**单租户、自托管**的同步方案，不是多用户账号系统。不要把同一个 token 发给不信任的人。
> Node 模式的 API 存储是进程内存；需要持久化请用 Cloudflare KV，或自行把 `server/api/state.ts` 的 memory fallback 换成数据库。

## 数据格式与迁移

localStorage key 保持为 `bento_startpage_data_v1`，当前 schema 为 v2：

```ts
interface NavData {
  schemaVersion: 2;
  updatedAt: string;
  settings: { theme: 'light' | 'dark' | 'system'; defaultEngine: string };
  categories: { id: string; name: string; description?: string }[];
  links: {
    id: string;
    title: string;
    desc: string;
    url: string;
    icon: string;
    categoryId: string;
    pinned: boolean;
  }[];
  calendarMemos: Record<string, { id: string; text: string; done: boolean }[]>;
}
```

- 读取 v1 数据时自动补齐字段并回写；解析失败会把原始内容备份到 `bento_startpage_data_v1_corrupt`，不覆盖。
- 导入 JSON 前用 valibot 校验；失败只提示错误，不修改现有数据。
- 日历备忘按 `YYYY-MM-DD` 分组。
- 节气按 1900–2100 通用公式计算；节假日展示的是节日名称与常见民俗，不包含每年国务院公布的调休/补班安排。

## 隐私

- 默认不上传书签、分类、备忘；所有编辑只写 localStorage。
- 站点图标通过 Google favicon 服务加载；可填写自定义图标 URL 替代。
- 公开目录来自仓库 JSON，和应用内私人数据完全分开。
- `/`、`/app`、`/calendar` 标记 `noindex, nofollow`；robots.txt 同步 disallow。

## 已知限制

- 应用是两页 MPA：`/` 与 `/calendar` 之间是整页跳转（日历本身通常在新标签页打开），没有 Vue Router。
- 根路径 `/` 是个人应用，不做 SEO；公开搜索入口是 `/explore` 与 `/about`。
- 原单文件版的「下载 calendar.html」已改为 `/calendar` 页面 + 打印；如需离线单文件导出，可自行加构建脚本。
- 云同步是单租户 token 模式；多用户账号 / RLS 不在当前范围。
- 公开页没有客户端搜索/筛选，以保证 0 框架 JS；需要时再加小岛并重测预算。

## 贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。公开目录条目、文档修正、部署适配都欢迎；提交前请跑：

```bash
pnpm check && pnpm lint && pnpm test && pnpm build
```

## License

[MIT](LICENSE) © 2026 placidluffy

第三方组件与字体许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
