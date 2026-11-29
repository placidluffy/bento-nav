import { describe, expect, it } from 'vitest';
import { getDayMeta } from '@/lib/calendar-meta';

function meta(year: number, month: number, day: number) {
  return getDayMeta(new Date(year, month - 1, day, 12));
}

function names(year: number, month: number, day: number) {
  return meta(year, month, day).labels.map((label) => label.name);
}

describe('calendar meta', () => {
  it('marks statutory holidays', () => {
    expect(names(2026, 1, 1)).toContain('元旦');
    expect(names(2026, 2, 17)).toContain('春节');
    expect(names(2026, 4, 5)).toContain('清明节');
    expect(names(2026, 5, 1)).toContain('劳动节');
    expect(names(2026, 6, 19)).toContain('端午节');
    expect(names(2026, 9, 25)).toContain('中秋节');
    expect(names(2026, 10, 1)).toContain('国庆节');
  });

  it('marks 除夕 before Spring Festival', () => {
    expect(names(2026, 2, 16)).toContain('除夕');
    expect(meta(2026, 2, 16).lunarFull).toContain('腊月');
  });

  it('marks lunar and solar festivals', () => {
    expect(names(2026, 3, 3)).toContain('元宵节');
    expect(names(2026, 2, 14)).toContain('情人节');
    expect(names(2026, 3, 8)).toContain('妇女节');
    expect(names(2026, 5, 10)).toContain('母亲节');
    expect(names(2026, 11, 26)).toContain('感恩节');
  });

  it('marks the 24 solar terms', () => {
    expect(meta(2026, 2, 4).solarTerm).toBe('立春');
    expect(names(2026, 2, 4)).toContain('立春');
    expect(meta(2026, 4, 5).solarTerm).toBe('清明');
    expect(meta(2026, 6, 21).solarTerm).toBe('夏至');
    expect(meta(2026, 12, 22).solarTerm).toBe('冬至');
  });

  it('returns a usable lunar label for ordinary days', () => {
    const day = meta(2026, 11, 28);
    expect(day.lunarFull).toContain('农历');
    expect(day.primary).toBeUndefined();
  });
});
