import { describe, expect, it } from 'vitest';
import {
  formatClock,
  formatDateKey,
  getChineseLunarText,
  getISOWeekNumber,
  getRelativeDayLabel,
  parseDateKey,
} from '@/lib/date';

describe('date', () => {
  it('round-trips date keys', () => {
    const date = new Date(2026, 10, 28);
    const key = formatDateKey(date);
    expect(key).toBe('2026-11-28');
    expect(parseDateKey(key).getTime()).toBe(date.getTime());
  });

  it('formats the clock with padding', () => {
    expect(formatClock(new Date(2026, 10, 28, 9, 5, 3))).toBe('09:05:03');
  });

  it('computes ISO week numbers', () => {
    expect(getISOWeekNumber(new Date(2026, 0, 1))).toBe(1);
    expect(getISOWeekNumber(new Date(2026, 11, 31))).toBe(53);
  });

  it('returns lunar text when Intl supports the chinese calendar', () => {
    const text = getChineseLunarText(new Date(2026, 10, 28), true);
    expect(text === '' || text.startsWith('农历')).toBe(true);
  });

  it('labels relative days', () => {
    expect(getRelativeDayLabel(new Date())).toBe('今天');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(getRelativeDayLabel(tomorrow)).toBe('明天');
  });
});
