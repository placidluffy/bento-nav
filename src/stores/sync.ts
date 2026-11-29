import { reactive, watch } from 'vue';
import {
  fetchRemoteState,
  getSyncToken,
  pushRemoteState,
  setSyncToken,
  type RemoteState,
} from '@/lib/storage/remote';
import { navState, persistNow } from './nav';
import { setTheme } from './theme';
import { showToast } from './ui';

type SyncStatus = 'disabled' | 'idle' | 'syncing' | 'synced' | 'conflict' | 'error' | 'offline';

export const syncState = reactive<{
  status: SyncStatus;
  message: string;
  version: number;
  hasToken: boolean;
  conflict: RemoteState | null;
}>({
  status: 'idle',
  message: '',
  version: 0,
  hasToken: false,
  conflict: null,
});

const remoteMode = import.meta.env.PUBLIC_SYNC_MODE === 'remote';

let initialized = false;
let adopting = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let watching = false;
let lastSyncedAt = '';

function isRemoteEnabled(): boolean {
  return remoteMode;
}

function adoptRemote(remote: RemoteState): void {
  if (!remote.data) return;
  adopting = true;
  navState.data = remote.data;
  setTheme(remote.data.settings.theme);
  persistNow();
  adopting = false;
  lastSyncedAt = remote.data.updatedAt;
  syncState.version = remote.version;
  syncState.conflict = null;
  syncState.status = 'synced';
  syncState.message = '已从云端恢复';
}

function schedulePush(delay = 800): void {
  if (!isRemoteEnabled() || !syncState.hasToken || syncState.status === 'conflict') return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void push();
  }, delay);
}

export async function push(): Promise<void> {
  if (!isRemoteEnabled() || !syncState.hasToken || adopting) return;
  if (!navigator.onLine) {
    syncState.status = 'offline';
    syncState.message = '离线，联网后自动重试';
    return;
  }

  syncState.status = 'syncing';
  syncState.message = '正在同步…';
  try {
    const result = await pushRemoteState(navState.data, syncState.version);
    if (result.ok) {
      syncState.version = result.version || syncState.version + 1;
      lastSyncedAt = navState.data.updatedAt;
      syncState.status = 'synced';
      syncState.message = '已同步';
      return;
    }
    if (result.conflict) {
      syncState.conflict = result.conflict;
      syncState.status = 'conflict';
      syncState.message = '云端有更新的数据，请选择保留版本';
      return;
    }
    syncState.status = 'error';
    syncState.message = result.error || '同步失败';
  } catch (error) {
    const message = error instanceof Error ? error.message : '同步失败';
    syncState.status = message.includes('未配置') ? 'idle' : 'error';
    syncState.message = message;
  }
}

export async function pull(): Promise<void> {
  if (!isRemoteEnabled()) {
    syncState.status = 'disabled';
    return;
  }
  if (!syncState.hasToken) {
    syncState.status = 'idle';
    syncState.message = '配置同步令牌后启用云同步';
    return;
  }
  if (!navigator.onLine) {
    syncState.status = 'offline';
    syncState.message = '当前离线，本地编辑仍可用';
    return;
  }

  syncState.status = 'syncing';
  syncState.message = '正在读取云端…';
  try {
    const remote = await fetchRemoteState();
    if (!remote || !remote.data) {
      syncState.status = 'synced';
      syncState.message = '云端暂无数据，已准备首次上传';
      await push();
      return;
    }

    const remoteTime = remote.updatedAt ? Date.parse(remote.updatedAt) : 0;
    const localTime = Date.parse(navState.data.updatedAt) || 0;
    // 首次打开时本地只是默认数据，即使时间戳更新也不能覆盖云端。
    if (!navState.hasStoredData || remoteTime > localTime) {
      adoptRemote(remote);
      showToast('已载入云端最新数据');
    } else {
      syncState.version = remote.version;
      await push();
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : '读取云端失败';
    syncState.status = message.includes('未配置') ? 'idle' : 'error';
    syncState.message = message;
  }
}

export function resolveConflict(choice: 'cloud' | 'local'): void {
  const conflict = syncState.conflict;
  if (!conflict) return;
  if (choice === 'cloud' && conflict.data) {
    adoptRemote(conflict);
    showToast('已使用云端数据');
    return;
  }
  syncState.version = conflict.version;
  syncState.conflict = null;
  syncState.status = 'synced';
  void push();
}

export function saveSyncToken(token: string): void {
  setSyncToken(token);
  syncState.hasToken = Boolean(token.trim());
  syncState.conflict = null;
  if (syncState.hasToken) void pull();
  else {
    syncState.status = 'idle';
    syncState.message = '已清除同步令牌';
  }
}

export function initSync(): void {
  if (!isRemoteEnabled()) {
    syncState.status = 'disabled';
    syncState.message = '纯本地模式';
    return;
  }
  syncState.hasToken = Boolean(getSyncToken());
  if (initialized) return;
  initialized = true;

  if (!watching) {
    watching = true;
    watch(
      () => navState.data.updatedAt,
      () => {
        if (adopting) return;
        if (navState.data.updatedAt === lastSyncedAt) return;
        schedulePush();
      },
    );
    window.addEventListener('online', () => {
      if (syncState.status === 'offline' || syncState.status === 'error') void pull();
    });
  }

  void pull();
}
