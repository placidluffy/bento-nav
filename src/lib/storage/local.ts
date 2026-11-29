import { STORAGE_KEY, createDefaultData, normalizeData, type NavData } from '../schema';

const BACKUP_KEY = `${STORAGE_KEY}_backup`;
const CORRUPT_KEY = `${STORAGE_KEY}_corrupt`;

export interface LoadResult {
  data: NavData;
  recovered: boolean;
  /** 是否读取到了真实的历史数据；首次打开/损坏恢复时为 false。 */
  hasStoredData: boolean;
  error?: string;
}

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadLocalData(): LoadResult {
  if (!hasStorage()) {
    return { data: createDefaultData(), recovered: false, hasStoredData: false };
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return { data: createDefaultData(), recovered: false, hasStoredData: false };
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    const data = normalizeData(parsed);
    if (!data) throw new Error('数据结构不符合规范');
    // 旧版本数据只读不写会让 schema 一直停留在 v1；迁移成功后回写一次。
    const rawVersion =
      parsed && typeof parsed === 'object' && 'schemaVersion' in parsed
        ? (parsed as { schemaVersion?: number }).schemaVersion
        : 1;
    if (rawVersion !== 2) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
    return { data, recovered: false, hasStoredData: true };
  } catch (error) {
    try {
      window.localStorage.setItem(CORRUPT_KEY, raw);
    } catch {
      // 保存失败也不应阻断应用启动
    }
    return {
      data: createDefaultData(),
      recovered: true,
      hasStoredData: false,
      error: error instanceof Error ? error.message : '本地数据解析失败',
    };
  }
}

export function saveLocalData(data: NavData): void {
  if (!hasStorage()) return;
  try {
    const current = window.localStorage.getItem(STORAGE_KEY);
    if (current) window.localStorage.setItem(BACKUP_KEY, current);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 配额不足或隐私模式下静默失败，store 会把状态标为 error
    throw new Error('localStorage 写入失败');
  }
}

export function readCorruptRaw(): string | null {
  if (!hasStorage()) return null;
  return window.localStorage.getItem(CORRUPT_KEY);
}
