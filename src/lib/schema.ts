import * as v from 'valibot';
import curated from '../../data/curated-links.json';

export interface Category {
  id: string;
  name: string;
  description?: string;
}

export interface LinkItem {
  id: string;
  title: string;
  desc: string;
  url: string;
  icon: string;
  categoryId: string;
  pinned: boolean;
}

export interface Memo {
  id: string;
  text: string;
  done: boolean;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Settings {
  theme: ThemeMode;
  defaultEngine: string;
}

export interface NavData {
  schemaVersion: 2;
  updatedAt: string;
  settings: Settings;
  categories: Category[];
  links: LinkItem[];
  calendarMemos: Record<string, Memo[]>;
}

export interface SeedData {
  categories: Category[];
  links: LinkItem[];
}

export const SEED = curated as SeedData;

export const STORAGE_KEY = 'bento_startpage_data_v1';
export const THEME_KEY = 'bento-color-mode';
export const SYNC_TOKEN_KEY = 'bento-sync-token';
export const ALL_CATEGORY: Category = { id: 'all', name: '全部' };

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  defaultEngine: 'google',
};

const CategorySchema = v.object({
  id: v.string(),
  name: v.string(),
  description: v.optional(v.string()),
});

const LinkSchema = v.object({
  id: v.string(),
  title: v.string(),
  desc: v.optional(v.string(), ''),
  url: v.string(),
  icon: v.optional(v.string(), ''),
  categoryId: v.string(),
  pinned: v.optional(v.boolean(), false),
});

const MemoSchema = v.object({
  id: v.string(),
  text: v.string(),
  done: v.optional(v.boolean(), false),
});

const SettingsSchema = v.object({
  theme: v.optional(v.picklist(['light', 'dark', 'system']), 'system'),
  defaultEngine: v.optional(v.string(), 'google'),
});

const NavDataSchema = v.object({
  schemaVersion: v.optional(v.number(), 1),
  updatedAt: v.optional(v.string()),
  settings: v.optional(SettingsSchema, { theme: 'system', defaultEngine: 'google' }),
  categories: v.array(CategorySchema),
  links: v.array(LinkSchema),
  calendarMemos: v.optional(v.record(v.string(), v.array(MemoSchema)), {}),
});

export type ImportResult = { ok: true; data: NavData } | { ok: false; error: string };

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function normalizeTheme(theme: string | undefined): ThemeMode {
  return theme === 'dark' || theme === 'light' || theme === 'system' ? theme : 'system';
}

export function createDefaultData(): NavData {
  return {
    schemaVersion: 2,
    updatedAt: new Date().toISOString(),
    settings: clone(DEFAULT_SETTINGS),
    categories: [clone(ALL_CATEGORY), ...clone(SEED.categories)],
    links: clone(SEED.links).map((link) => ({ ...link, url: normalizeUrl(link.url) })),
    calendarMemos: {},
  };
}

/**
 * 把 localStorage / 导入 JSON 中的历史数据规范化为当前 schema。
 * 返回 null 表示结构不可用，调用方应保留原始数据并提示用户。
 */
export function normalizeData(input: unknown): NavData | null {
  const parsed = v.safeParse(NavDataSchema, input);
  if (!parsed.success) return null;

  const raw = parsed.output;
  const usedIds = new Set<string>();
  const categories: Category[] = [];

  for (const category of raw.categories) {
    const id = String(category.id || '').trim();
    const name = String(category.name || '').trim();
    if (!id || !name || usedIds.has(id)) continue;
    usedIds.add(id);
    categories.push({
      id,
      name,
      description: category.description?.trim() || undefined,
    });
  }

  if (categories.length === 0) return null;

  const realCategories = categories.filter((category) => category.id !== 'all');
  if (realCategories.length === 0) {
    categories.push({ id: 'uncategorized', name: '未分类' });
  }

  if (!categories.some((category) => category.id === 'all')) {
    categories.unshift(clone(ALL_CATEGORY));
  }

  const validCategoryIds = new Set(categories.map((category) => category.id));
  const fallbackCategoryId =
    categories.find((category) => category.id !== 'all')?.id || 'uncategorized';

  const links: LinkItem[] = [];
  const linkIds = new Set<string>();
  for (const link of raw.links) {
    const id = String(link.id || '').trim();
    const title = String(link.title || '').trim();
    const url = normalizeUrl(String(link.url || ''));
    if (!id || !title || !url || linkIds.has(id)) continue;
    linkIds.add(id);
    links.push({
      id,
      title,
      url,
      desc: String(link.desc || '').trim(),
      icon: String(link.icon || '').trim(),
      categoryId: validCategoryIds.has(link.categoryId) ? link.categoryId : fallbackCategoryId,
      pinned: Boolean(link.pinned),
    });
  }

  const calendarMemos: Record<string, Memo[]> = {};
  for (const [dateKey, list] of Object.entries(raw.calendarMemos || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
    const memos = list
      .filter((memo) => memo.text.trim().length > 0)
      .map((memo) => ({
        id:
          String(memo.id || '').trim() || `memo-${dateKey}-${Math.random().toString(16).slice(2)}`,
        text: String(memo.text).trim(),
        done: Boolean(memo.done),
      }));
    if (memos.length > 0) calendarMemos[dateKey] = memos;
  }

  return {
    schemaVersion: 2,
    updatedAt: raw.updatedAt || new Date().toISOString(),
    settings: {
      theme: normalizeTheme(raw.settings?.theme),
      defaultEngine: raw.settings?.defaultEngine || 'google',
    },
    categories,
    links,
    calendarMemos,
  };
}

export function parseImport(input: unknown): ImportResult {
  const data = normalizeData(input);
  if (!data) {
    return {
      ok: false,
      error: 'JSON 结构不符合规范：需要 categories 与 links 数组，且至少有一个分类。',
    };
  }
  return { ok: true, data };
}
