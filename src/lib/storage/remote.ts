import { SYNC_TOKEN_KEY, type NavData } from '../schema';

export interface RemoteState {
  version: number;
  updatedAt: string | null;
  data: NavData | null;
}

export interface PushResult {
  ok: boolean;
  version?: number;
  updatedAt?: string;
  conflict?: RemoteState;
  error?: string;
}

const API_BASE = (import.meta.env.PUBLIC_API_BASE || '').replace(/\/$/, '');

function endpoint(): string {
  return `${API_BASE}/api/state/`;
}

export function getSyncToken(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(SYNC_TOKEN_KEY) || '';
}

export function setSyncToken(token: string): void {
  if (typeof window === 'undefined') return;
  if (token.trim()) window.localStorage.setItem(SYNC_TOKEN_KEY, token.trim());
  else window.localStorage.removeItem(SYNC_TOKEN_KEY);
}

async function request(init: RequestInit): Promise<Response> {
  const token = getSyncToken();
  if (!token) throw new Error('未配置同步令牌');
  return fetch(endpoint(), {
    ...init,
    headers: {
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
}

export async function fetchRemoteState(): Promise<RemoteState | null> {
  const response = await request({ method: 'GET' });
  if (response.status === 404) return null;
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error || `云端读取失败 (${response.status})`);
  }
  const payload = (await response.json()) as RemoteState;
  return {
    version: payload.version || 0,
    updatedAt: payload.updatedAt || null,
    data: payload.data || null,
  };
}

export async function pushRemoteState(data: NavData, baseVersion: number): Promise<PushResult> {
  const response = await request({
    method: 'PUT',
    body: JSON.stringify({ baseVersion, data }),
  });

  if (response.status === 409) {
    const payload = (await response.json()) as RemoteState & { error?: string };
    return {
      ok: false,
      conflict: {
        version: payload.version || 0,
        updatedAt: payload.updatedAt || null,
        data: payload.data || null,
      },
    };
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    return { ok: false, error: payload?.error || `云端写入失败 (${response.status})` };
  }

  const payload = (await response.json()) as RemoteState;
  return {
    ok: true,
    version: payload.version,
    updatedAt: payload.updatedAt || undefined,
  };
}
