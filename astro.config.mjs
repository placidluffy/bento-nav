import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node';

const site = process.env.PUBLIC_SITE_URL || 'http://localhost:4321';
const base = process.env.PUBLIC_BASE_PATH || '/';
const remote = process.env.PUBLIC_SYNC_MODE === 'remote';
const syncMode = process.env.PUBLIC_SYNC_MODE || 'local';
const apiBase = process.env.PUBLIC_API_BASE || '';
const basePath = base.endsWith('/') ? base : `${base}/`;

// remote 构建才注入 /api/state，保证默认静态产物里没有服务端路由。
const remoteApiIntegration = {
  name: 'bento-nav:remote-api',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      if (!remote) return;
      injectRoute({
        pattern: '/api/state',
        entrypoint: './server/api/state.ts',
        prerender: false,
      });
    },
  },
};

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  // 只有 remote 模式才需要服务端；默认构建输出纯静态 dist/。
  adapter: remote ? node({ mode: 'standalone' }) : undefined,
  integrations: [
    vue(),
    remoteApiIntegration,
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname;
        // 根路径是个人应用（noindex），公开入口是 /explore 与 /about。
        if (path === basePath) return false;
        return !/\/(app|calendar|api)(\/|$)/.test(path);
      },
    }),
  ],
  vite: {
    define: {
      // 让 shell 环境变量在 server/client 两侧都按构建值内联，避免只读 .env。
      'import.meta.env.PUBLIC_SYNC_MODE': JSON.stringify(syncMode),
      'import.meta.env.PUBLIC_API_BASE': JSON.stringify(apiBase),
    },
    plugins: [tailwindcss()],
  },
});
