import { reactive } from 'vue';
import {
  ALL_CATEGORY,
  createDefaultData,
  parseImport,
  type Category,
  type LinkItem,
  type Memo,
  type NavData,
  type ThemeMode,
} from '@/lib/schema';
import { loadLocalData, saveLocalData } from '@/lib/storage/local';
import { createId } from '@/lib/ids';
import { filterLinks } from '@/lib/search';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface NavState {
  data: NavData;
  ready: boolean;
  recovered: boolean;
  loadError: string;
  hasStoredData: boolean;
  currentCategory: string;
  searchQuery: string;
  isEditMode: boolean;
  saveState: SaveState;
  lastSavedAt: string | null;
}

export const navState = reactive<NavState>({
  data: createDefaultData(),
  ready: false,
  recovered: false,
  loadError: '',
  hasStoredData: false,
  currentCategory: 'all',
  searchQuery: '',
  isEditMode: false,
  saveState: 'idle',
  lastSavedAt: null,
});

let initialized = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let flushRegistered = false;

export function initNavStore(): void {
  if (initialized) return;
  initialized = true;
  const result = loadLocalData();
  navState.data = result.data;
  navState.recovered = result.recovered;
  navState.hasStoredData = result.hasStoredData;
  navState.loadError = result.error || '';
  navState.ready = true;

  // 防抖保存最多延迟 250ms；离开页面/切到后台时立即落盘，避免刚编辑就丢失。
  if (!flushRegistered && typeof window !== 'undefined') {
    flushRegistered = true;
    window.addEventListener('pagehide', () => flushPendingSave());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushPendingSave();
    });
  }
}

export function persistNav(): void {
  navState.hasStoredData = true;
  navState.data.updatedAt = new Date().toISOString();
  navState.saveState = 'saving';
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      saveLocalData(navState.data);
      navState.saveState = 'saved';
      navState.lastSavedAt = navState.data.updatedAt;
    } catch (error) {
      navState.saveState = 'error';
      navState.loadError = error instanceof Error ? error.message : '保存失败';
    }
  }, 250);
}

export function flushPendingSave(): void {
  if (saveTimer) persistNow();
}

export function persistNow(): void {
  navState.hasStoredData = true;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  try {
    saveLocalData(navState.data);
    navState.saveState = 'saved';
    navState.lastSavedAt = navState.data.updatedAt;
  } catch (error) {
    navState.saveState = 'error';
    navState.loadError = error instanceof Error ? error.message : '保存失败';
  }
}

function realCategories(): Category[] {
  return navState.data.categories.filter((category) => category.id !== 'all');
}

export function visibleLinks(): LinkItem[] {
  return filterLinks(navState.data.links, navState.searchQuery, navState.currentCategory);
}

export function pinnedLinks(): LinkItem[] {
  return navState.data.links.filter((link) => link.pinned).slice(0, 9);
}

export function categoryCount(categoryId: string): number {
  if (categoryId === 'all') return navState.data.links.length;
  return navState.data.links.filter((link) => link.categoryId === categoryId).length;
}

export function setCategory(categoryId: string): void {
  navState.currentCategory = categoryId;
}

export function setSearchQuery(query: string): void {
  navState.searchQuery = query;
}

export function clearSearch(): void {
  navState.searchQuery = '';
}

export function toggleEditMode(): void {
  navState.isEditMode = !navState.isEditMode;
}

export function addLink(input: {
  title: string;
  url: string;
  desc?: string;
  categoryId: string;
  icon?: string;
  pinned?: boolean;
}): LinkItem {
  const url = /^https?:\/\//i.test(input.url.trim())
    ? input.url.trim()
    : `https://${input.url.trim()}`;
  const link: LinkItem = {
    id: createId('link'),
    title: input.title.trim(),
    url,
    desc: (input.desc || '').trim(),
    icon: (input.icon || '').trim(),
    categoryId: input.categoryId,
    pinned: Boolean(input.pinned),
  };
  navState.data.links.unshift(link);
  persistNav();
  return link;
}

export function updateLink(id: string, patch: Partial<LinkItem>): void {
  const index = navState.data.links.findIndex((link) => link.id === id);
  if (index === -1) return;
  navState.data.links[index] = { ...navState.data.links[index], ...patch };
  persistNav();
}

export function deleteLink(id: string): void {
  navState.data.links = navState.data.links.filter((link) => link.id !== id);
  persistNav();
}

export function togglePin(id: string): void {
  const link = navState.data.links.find((item) => item.id === id);
  if (!link) return;
  link.pinned = !link.pinned;
  persistNav();
}

export function reorderLinks(fromId: string, toId: string): void {
  const fromIndex = navState.data.links.findIndex((link) => link.id === fromId);
  const toIndex = navState.data.links.findIndex((link) => link.id === toId);
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;
  const [moved] = navState.data.links.splice(fromIndex, 1);
  navState.data.links.splice(toIndex, 0, moved);
  persistNav();
}

export function addCategory(name: string): Category | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const category: Category = { id: createId('cat'), name: trimmed.slice(0, 20) };
  navState.data.categories.push(category);
  persistNav();
  return category;
}

export function renameCategory(id: string, name: string): void {
  if (id === 'all') return;
  const trimmed = name.trim().slice(0, 20);
  if (!trimmed) return;
  const category = navState.data.categories.find((item) => item.id === id);
  if (!category) return;
  category.name = trimmed;
  persistNav();
}

export function moveCategory(id: string, direction: -1 | 1): void {
  const editable = navState.data.categories.filter((category) => category.id !== 'all');
  const index = editable.findIndex((category) => category.id === id);
  const nextIndex = index + direction;
  if (index === -1 || nextIndex < 0 || nextIndex >= editable.length) return;
  const [moved] = editable.splice(index, 1);
  editable.splice(nextIndex, 0, moved);
  navState.data.categories = [ALL_CATEGORY, ...editable];
  persistNav();
}

export function deleteCategory(id: string): boolean {
  if (id === 'all') return false;
  const categories = realCategories();
  if (categories.length <= 1) return false;
  const target = categories.find((category) => category.id !== id);
  if (!target) return false;
  navState.data.links.forEach((link) => {
    if (link.categoryId === id) link.categoryId = target.id;
  });
  navState.data.categories = navState.data.categories.filter((category) => category.id !== id);
  if (navState.currentCategory === id) navState.currentCategory = 'all';
  persistNav();
  return true;
}

export function addMemo(dateKey: string, text: string): Memo | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const memo: Memo = { id: createId('memo'), text: trimmed.slice(0, 60), done: false };
  const list = navState.data.calendarMemos[dateKey] || [];
  navState.data.calendarMemos[dateKey] = [...list, memo];
  persistNav();
  return memo;
}

export function toggleMemo(dateKey: string, memoId: string): void {
  const list = navState.data.calendarMemos[dateKey];
  if (!list) return;
  const memo = list.find((item) => item.id === memoId);
  if (!memo) return;
  memo.done = !memo.done;
  persistNav();
}

export function deleteMemo(dateKey: string, memoId: string): void {
  const list = navState.data.calendarMemos[dateKey];
  if (!list) return;
  const remaining = list.filter((item) => item.id !== memoId);
  if (remaining.length === 0) delete navState.data.calendarMemos[dateKey];
  else navState.data.calendarMemos[dateKey] = remaining;
  persistNav();
}

export function setDefaultEngine(engineId: string): void {
  navState.data.settings.defaultEngine = engineId;
  persistNav();
}

export function setThemePreference(mode: ThemeMode): void {
  navState.data.settings.theme = mode;
  persistNav();
}

export function importFromJson(text: string): { ok: boolean; error?: string } {
  try {
    const parsed = JSON.parse(text) as unknown;
    const result = parseImport(parsed);
    if (!result.ok) return { ok: false, error: result.error };
    const previous = JSON.stringify(navState.data, null, 2);
    navState.data = result.data;
    navState.currentCategory = 'all';
    navState.searchQuery = '';
    persistNow();
    try {
      window.localStorage.setItem('bento_startpage_data_v1_pre_import', previous);
    } catch {
      // 忽略备份失败
    }
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? `JSON 解析失败：${error.message}` : 'JSON 解析失败',
    };
  }
}

export function resetData(): void {
  navState.data = createDefaultData();
  navState.currentCategory = 'all';
  navState.searchQuery = '';
  navState.isEditMode = false;
  persistNow();
}
