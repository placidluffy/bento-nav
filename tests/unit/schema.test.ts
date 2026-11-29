import { describe, expect, it } from 'vitest';
import { createDefaultData, normalizeData, parseImport, SEED } from '@/lib/schema';

describe('schema', () => {
  it('creates default data with the all category and seeds', () => {
    const data = createDefaultData();
    expect(data.schemaVersion).toBe(2);
    expect(data.categories[0]).toMatchObject({ id: 'all', name: '全部' });
    expect(data.categories).toHaveLength(SEED.categories.length + 1);
    expect(data.links).toHaveLength(SEED.links.length);
    expect(data.calendarMemos).toEqual({});
  });

  it('normalizes a legacy v1 payload', () => {
    const data = normalizeData({
      settings: { theme: 'dark', defaultEngine: 'github' },
      categories: [
        { id: 'all', name: '全部' },
        { id: 'dev', name: '开发' },
      ],
      links: [
        {
          id: 'l1',
          title: 'Example',
          url: 'example.com',
          categoryId: 'dev',
        },
      ],
      calendarMemos: {
        '2026-11-28': [{ id: 'm1', text: '备忘', done: false }],
      },
    });

    expect(data?.schemaVersion).toBe(2);
    expect(data?.links[0]).toMatchObject({
      url: 'https://example.com',
      desc: '',
      icon: '',
      pinned: false,
    });
    expect(data?.settings).toEqual({ theme: 'dark', defaultEngine: 'github' });
    expect(data?.calendarMemos['2026-11-28']).toHaveLength(1);
  });

  it('adds the all category when missing and falls back for unknown categories', () => {
    const data = normalizeData({
      categories: [{ id: 'dev', name: '开发' }],
      links: [
        {
          id: 'l1',
          title: 'Example',
          url: 'https://example.com',
          categoryId: 'missing',
        },
      ],
    });

    expect(data?.categories[0].id).toBe('all');
    expect(data?.links[0].categoryId).toBe('dev');
  });

  it('rejects malformed payloads', () => {
    expect(normalizeData(null)).toBeNull();
    expect(normalizeData({ categories: [], links: [] })).toBeNull();
    expect(normalizeData({ categories: [{ id: 'all', name: '全部' }], links: [] })).not.toBeNull();
  });

  it('parseImport returns a friendly error for invalid input', () => {
    const result = parseImport({ links: [] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('categories');
  });
});
