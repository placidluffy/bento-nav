import { computed, reactive } from 'vue';
import { formatDateKey, parseDateKey } from '@/lib/date';
import { navState } from './nav';
import type { Memo } from '@/lib/schema';

export const calendarState = reactive<{
  viewYear: number;
  viewMonth: number;
  selectedDateKey: string;
}>({
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth(),
  selectedDateKey: formatDateKey(new Date()),
});

let initialized = false;

export function initCalendarStore(): void {
  if (initialized) return;
  initialized = true;
  const today = new Date();
  calendarState.viewYear = today.getFullYear();
  calendarState.viewMonth = today.getMonth();
  calendarState.selectedDateKey = formatDateKey(today);
}

export function changeMonth(delta: number): void {
  let month = calendarState.viewMonth + delta;
  let year = calendarState.viewYear;
  if (month < 0) {
    month = 11;
    year -= 1;
  } else if (month > 11) {
    month = 0;
    year += 1;
  }
  calendarState.viewMonth = month;
  calendarState.viewYear = year;
}

export function jumpToToday(): void {
  const today = new Date();
  calendarState.viewYear = today.getFullYear();
  calendarState.viewMonth = today.getMonth();
  calendarState.selectedDateKey = formatDateKey(today);
}

export function selectDay(dateKey: string): void {
  calendarState.selectedDateKey = dateKey;
  const date = parseDateKey(dateKey);
  calendarState.viewYear = date.getFullYear();
  calendarState.viewMonth = date.getMonth();
}

export const selectedMemos = computed<Memo[]>(() => {
  return navState.data.calendarMemos[calendarState.selectedDateKey] || [];
});

export const upcomingMemos = computed<Array<{ dateKey: string; memo: Memo }>>(() => {
  const entries: Array<{ dateKey: string; memo: Memo }> = [];
  for (const [dateKey, list] of Object.entries(navState.data.calendarMemos)) {
    for (const memo of list) {
      if (!memo.done) entries.push({ dateKey, memo });
    }
  }
  entries.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  return entries.slice(0, 4);
});
