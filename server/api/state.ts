import type { APIRoute } from 'astro';
import { normalizeData } from '@/lib/schema';

// 只在 remote 构建时由 astro.config.mjs 注入此路由；这里保持按需渲染。
export const prerender = false;

interface KVNamespaceLike {
  get(key: string, type?: 'json'): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
}

interface StoredState {
  version: number;
  updatedAt: string;
  data: unknown;
}

// 仅用于没有绑定 KV 的本地开发；生产环境请绑定 Cloudflare KV。
const memoryStore = new Map<string, string>();

function getEnv(locals: unknown): Record<string, unknown> {
  const runtime = (locals as { runtime?: { env?: Record<string, unknown> } })?.runtime;
  return runtime?.env || {};
}

function getToken(env: Record<string, unknown>): string {
  const nodeToken = typeof process !== 'undefined' && process.env ? process.env.SYNC_TOKEN : '';
  return String(env.SYNC_TOKEN || nodeToken || '');
}

function isAuthorized(request: Request, env: Record<string, unknown>): boolean {
  const token = getToken(env);
  if (!token) return false;
  return request.headers.get('authorization') === `Bearer ${token}`;
}

function corsHeaders(env: Record<string, unknown>): HeadersInit {
  return {
    'Access-Control-Allow-Origin': String(env.SYNC_ALLOWED_ORIGIN || '*'),
    'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(data: unknown, status = 200, env: Record<string, unknown> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(env),
    },
  });
}

async function readState(kv: KVNamespaceLike | undefined): Promise<StoredState | null> {
  if (kv) return (await kv.get('nav:state', 'json')) as StoredState | null;
  const raw = memoryStore.get('nav:state');
  return raw ? (JSON.parse(raw) as StoredState) : null;
}

async function writeState(kv: KVNamespaceLike | undefined, state: StoredState): Promise<void> {
  const serialized = JSON.stringify(state);
  if (kv) await kv.put('nav:state', serialized);
  else memoryStore.set('nav:state', serialized);
}

export const OPTIONS: APIRoute = async ({ locals }) =>
  new Response(null, { status: 204, headers: corsHeaders(getEnv(locals)) });

export const GET: APIRoute = async ({ request, locals }) => {
  const env = getEnv(locals);
  if (!getToken(env)) {
    return json({ error: '服务端未配置 SYNC_TOKEN。' }, 503, env);
  }
  if (!isAuthorized(request, env)) {
    return json({ error: '未授权：请检查同步令牌。' }, 401, env);
  }

  try {
    const state = await readState(env.NAV_KV as KVNamespaceLike | undefined);
    return json(state || { version: 0, updatedAt: null, data: null }, 200, env);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : '读取云端数据失败。' }, 500, env);
  }
};

export const PUT: APIRoute = async ({ request, locals }) => {
  const env = getEnv(locals);
  if (!getToken(env)) {
    return json({ error: '服务端未配置 SYNC_TOKEN。' }, 503, env);
  }
  if (!isAuthorized(request, env)) {
    return json({ error: '未授权：请检查同步令牌。' }, 401, env);
  }

  let body: { baseVersion?: number; data?: unknown };
  try {
    body = (await request.json()) as { baseVersion?: number; data?: unknown };
  } catch {
    return json({ error: '请求体不是合法 JSON。' }, 400, env);
  }

  const data = normalizeData(body.data);
  if (!data) return json({ error: '数据结构不符合规范。' }, 400, env);

  try {
    const current = await readState(env.NAV_KV as KVNamespaceLike | undefined);
    const currentVersion = current?.version || 0;
    if (Number(body.baseVersion || 0) !== currentVersion) {
      return json(
        {
          error: '版本冲突：云端已有更新。',
          version: currentVersion,
          updatedAt: current?.updatedAt || null,
          data: current?.data || null,
        },
        409,
        env,
      );
    }

    const next: StoredState = {
      version: currentVersion + 1,
      updatedAt: new Date().toISOString(),
      data,
    };
    await writeState(env.NAV_KV as KVNamespaceLike | undefined, next);
    return json(next, 200, env);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : '写入云端数据失败。' }, 500, env);
  }
};
