<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ListTodo,
  Moon,
  Printer,
  Sun,
  Trash2,
} from '@lucide/vue';
import {
  addMemo,
  deleteMemo,
  initNavStore,
  navState,
  setThemePreference,
  toggleMemo,
} from '@/stores/nav';
import {
  calendarState,
  changeMonth,
  initCalendarStore,
  jumpToToday,
  selectDay,
  selectedMemos,
  upcomingMemos,
} from '@/stores/calendar';
import { initTheme, setTheme, themeState, toggleTheme } from '@/stores/theme';
import { initSync } from '@/stores/sync';
import { showToast } from '@/stores/ui';
import {
  formatDateKey,
  formatMonthTitle,
  formatSelectedDate,
  getISOWeekNumber,
  getRelativeDayLabel,
  parseDateKey,
} from '@/lib/date';
import { getDayMeta, type DayLabelKind } from '@/lib/calendar-meta';

const base = import.meta.env.BASE_URL;
const memoText = ref('');

const monthTitle = computed(() =>
  formatMonthTitle(calendarState.viewYear, calendarState.viewMonth),
);
const selectedDate = computed(() => parseDateKey(calendarState.selectedDateKey));
const selectedLabel = computed(() => formatSelectedDate(selectedDate.value));
const selectedMeta = computed(() => getDayMeta(selectedDate.value));
const selectedLunar = computed(() => selectedMeta.value.lunarFull);
const selectedTerm = computed(() => selectedMeta.value.solarTerm);
const showTermInLine = computed(
  () =>
    Boolean(selectedTerm.value) &&
    !selectedMeta.value.labels.some((label) => label.name === selectedTerm.value),
);
const selectedWeek = computed(() => `第 ${getISOWeekNumber(selectedDate.value)} 周`);
const selectedOffset = computed(() => getRelativeDayLabel(selectedDate.value));
const memoCount = computed(() => selectedMemos.value.length);

const cells = computed(() => {
  const year = calendarState.viewYear;
  const month = calendarState.viewMonth;
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const today = formatDateKey(new Date());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, month, 1 - startOffset + index);
    const key = formatDateKey(date);
    const memos = navState.data.calendarMemos[key] || [];
    const meta = getDayMeta(date);
    return {
      key,
      day: date.getDate(),
      isCurrentMonth: date.getMonth() === month,
      isToday: key === today,
      isSelected: key === calendarState.selectedDateKey,
      lunar: meta.lunarShort,
      labels: meta.labels,
      primary: meta.primary,
      solarTerm: meta.solarTerm,
      title: [meta.lunarFull, meta.solarTerm, ...meta.labels.map((label) => label.name)]
        .filter((value, index, list) => value && list.indexOf(value) === index)
        .join(' · '),
      memos,
    };
  });
});

const monthHighlights = computed(() => {
  const year = calendarState.viewYear;
  const month = calendarState.viewMonth;
  const total = new Date(year, month + 1, 0).getDate();
  const items: Array<{ day: number; names: string[]; kind: DayLabelKind }> = [];

  for (let day = 1; day <= total; day += 1) {
    const meta = getDayMeta(new Date(year, month, day, 12));
    const names = meta.labels.map((label) => label.name);
    if (names.length === 0) continue;
    items.push({
      day,
      names: Array.from(new Set(names)),
      kind: meta.labels[0]?.kind || 'solar-term',
    });
  }
  return items;
});

function labelClass(kind: DayLabelKind): string {
  if (kind === 'holiday') return 'font-medium text-red-600 dark:text-red-400';
  if (kind === 'festival') return 'text-amber-600 dark:text-amber-400';
  return 'text-teal-600 dark:text-teal-400';
}

function tagClass(kind: DayLabelKind): string {
  if (kind === 'holiday') return 'border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400';
  if (kind === 'festival')
    return 'border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400';
  return 'border-teal-500/20 bg-teal-500/10 text-teal-600 dark:text-teal-400';
}

function add() {
  const memo = addMemo(calendarState.selectedDateKey, memoText.value);
  if (!memo) return;
  memoText.value = '';
  showToast('已添加备忘');
}

function toggle(id: string) {
  toggleMemo(calendarState.selectedDateKey, id);
}

function remove(id: string) {
  deleteMemo(calendarState.selectedDateKey, id);
  showToast('已删除备忘');
}

function handleToggleTheme() {
  const mode = toggleTheme();
  setThemePreference(mode);
  showToast(mode === 'dark' ? '已切换至深色模式' : '已切换至浅色模式');
}

function printCalendar() {
  window.print();
}

onMounted(() => {
  initNavStore();
  initCalendarStore();
  initTheme(navState.data.settings.theme);
  setTheme(themeState.mode);
  initSync();
});
</script>

<template>
  <div
    class="mx-auto flex min-h-screen w-full max-w-[1200px] flex-col px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
  >
    <header class="mb-6 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
      <div class="flex items-center gap-3">
        <a
          :href="base"
          class="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white/80 px-3 py-2 text-xs font-medium text-zinc-700 shadow-sm transition-all hover:border-zinc-300 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:border-zinc-700"
        >
          <ArrowLeft class="h-3.5 w-3.5" />
          <span>返回导航</span>
        </a>
        <div class="hidden h-4 w-px bg-zinc-200 sm:block dark:bg-zinc-800" />
        <div class="flex items-center gap-2">
          <span
            class="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400"
          >
            <CalendarDays class="h-4 w-4" />
          </span>
          <h1
            class="font-mono text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50"
          >
            {{ monthTitle }}
          </h1>
        </div>
      </div>

      <div class="flex items-center gap-2 print:hidden">
        <div
          class="flex items-center rounded-xl border border-zinc-200 bg-white/80 p-0.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/80"
        >
          <button
            type="button"
            title="上个月"
            class="rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            @click="changeMonth(-1)"
          >
            <ChevronLeft class="h-4 w-4" />
          </button>
          <button
            type="button"
            class="rounded-lg px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
            @click="jumpToToday"
          >
            今天
          </button>
          <button
            type="button"
            title="下个月"
            class="rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            @click="changeMonth(1)"
          >
            <ChevronRight class="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          title="打印日历"
          class="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white/80 px-3 py-2 text-xs font-medium text-zinc-700 shadow-sm transition-all hover:border-zinc-300 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:border-zinc-700"
          @click="printCalendar"
        >
          <Printer class="h-3.5 w-3.5 text-blue-500" />
          <span class="hidden sm:inline">打印</span>
        </button>

        <button
          type="button"
          title="切换深色/浅色主题"
          class="rounded-xl border border-zinc-200 bg-white/80 p-2 text-zinc-600 shadow-sm transition-all hover:border-zinc-300 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300 dark:hover:border-zinc-700"
          @click="handleToggleTheme"
        >
          <Sun v-if="themeState.effective === 'dark'" class="h-4 w-4 text-amber-400" />
          <Moon v-else class="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
        </button>
      </div>
    </header>

    <div class="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
      <section
        class="flex flex-col rounded-2xl border border-zinc-200/85 bg-white/80 p-4 shadow-sm backdrop-blur-md sm:p-5 lg:col-span-8 dark:border-zinc-800/90 dark:bg-zinc-900/70"
      >
        <div class="mb-2 grid grid-cols-7 gap-1.5 text-center">
          <div class="py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">周一</div>
          <div class="py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">周二</div>
          <div class="py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">周三</div>
          <div class="py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">周四</div>
          <div class="py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">周五</div>
          <div class="py-1 text-xs font-semibold text-blue-500/80 dark:text-blue-400/80">周六</div>
          <div class="py-1 text-xs font-semibold text-blue-500/80 dark:text-blue-400/80">周日</div>
        </div>

        <div
          class="mb-2 flex flex-wrap items-center gap-3 px-1 text-[10px] text-zinc-400 dark:text-zinc-500"
        >
          <span class="flex items-center gap-1">
            <span class="h-1.5 w-1.5 rounded-full bg-red-500"></span>节日
          </span>
          <span class="flex items-center gap-1">
            <span class="h-1.5 w-1.5 rounded-full bg-amber-500"></span>民俗
          </span>
          <span class="flex items-center gap-1">
            <span class="h-1.5 w-1.5 rounded-full bg-teal-500"></span>节气
          </span>
        </div>

        <div class="grid flex-1 grid-cols-7 gap-1.5">
          <button
            v-for="cell in cells"
            :key="cell.key"
            type="button"
            :title="cell.title"
            :aria-label="`${cell.key}${cell.title ? `，${cell.title}` : ''}${cell.memos.length ? `，${cell.memos.length} 项备忘` : ''}`"
            :class="[
              'relative flex min-h-[64px] flex-col rounded-xl border p-1.5 text-left transition-colors sm:min-h-[76px]',
              cell.isCurrentMonth
                ? 'border-zinc-200/70 bg-white/60 hover:border-zinc-300 dark:border-zinc-800/70 dark:bg-zinc-900/40 dark:hover:border-zinc-700'
                : 'border-transparent bg-transparent text-zinc-300 dark:text-zinc-700',
              cell.isSelected
                ? 'border-blue-500 bg-blue-500/5 ring-1 ring-blue-500/30 dark:bg-blue-500/10'
                : '',
            ]"
            @click="selectDay(cell.key)"
          >
            <span
              :class="[
                'flex h-5 w-5 items-center justify-center rounded-md font-mono text-[11px]',
                cell.isToday
                  ? 'bg-blue-600 text-white'
                  : cell.isCurrentMonth
                    ? 'text-zinc-700 dark:text-zinc-300'
                    : 'text-zinc-300 dark:text-zinc-700',
              ]"
            >
              {{ cell.day }}
            </span>
            <span
              v-if="cell.isCurrentMonth && cell.primary"
              :class="['mt-0.5 truncate text-[9px]', labelClass(cell.primary.kind)]"
            >
              {{ cell.primary.name }}
            </span>
            <span
              v-else-if="cell.lunar && cell.isCurrentMonth"
              class="mt-0.5 truncate text-[9px] text-zinc-400 dark:text-zinc-500"
            >
              {{ cell.lunar }}
            </span>
            <span v-if="cell.memos.length" class="mt-1 space-y-0.5 overflow-hidden">
              <span
                v-for="memo in cell.memos.slice(0, 2)"
                :key="memo.id"
                :class="[
                  'block truncate rounded px-1 py-0.5 text-[9px]',
                  memo.done
                    ? 'bg-zinc-200/70 text-zinc-400 line-through dark:bg-zinc-800 dark:text-zinc-500'
                    : 'bg-blue-500/15 font-medium text-blue-700 dark:text-blue-300',
                ]"
              >
                {{ memo.text }}
              </span>
            </span>
          </button>
        </div>

        <div
          v-if="monthHighlights.length"
          class="mt-3 border-t border-zinc-200/70 pt-3 dark:border-zinc-800/70"
        >
          <div
            class="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500"
          >
            <CalendarDays class="h-3 w-3 text-blue-500" />
            本月节日与节气
          </div>
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="item in monthHighlights"
              :key="item.day"
              class="rounded-lg border border-zinc-200/70 bg-zinc-50 px-1.5 py-0.5 text-[10px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400"
            >
              <span class="font-mono text-zinc-400">{{ item.day }}日</span>
              <span :class="['ml-1', labelClass(item.kind)]">{{ item.names.join(' / ') }}</span>
            </span>
          </div>
        </div>
      </section>

      <aside class="flex flex-col gap-5 lg:col-span-4">
        <div
          class="rounded-2xl border border-zinc-200/85 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-zinc-800/90 dark:bg-zinc-900/70"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {{ selectedLabel }}
              </div>
              <div class="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {{ selectedLunar }} · {{ selectedWeek }}
                <span v-if="showTermInLine"> · 节气 {{ selectedTerm }}</span>
              </div>
              <div v-if="selectedMeta.labels.length" class="mt-3 flex flex-wrap gap-1.5">
                <span
                  v-for="label in selectedMeta.labels"
                  :key="label.name"
                  :class="[
                    'rounded-full border px-2 py-0.5 text-[10px] font-medium',
                    tagClass(label.kind),
                  ]"
                >
                  {{ label.name }}
                </span>
              </div>
            </div>
            <span
              class="shrink-0 rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-[11px] font-medium text-blue-600 dark:text-blue-400"
            >
              {{ selectedOffset }}
            </span>
          </div>
        </div>

        <div
          class="flex flex-1 flex-col rounded-2xl border border-zinc-200/85 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-zinc-800/90 dark:bg-zinc-900/70"
        >
          <div class="mb-3.5 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <ListTodo class="h-4 w-4 text-blue-500" />
              <h2
                class="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                当日备忘事项
              </h2>
            </div>
            <span class="font-mono text-[11px] text-zinc-400">{{ memoCount }} 项</span>
          </div>

          <form class="mb-4 flex items-center gap-2 print:hidden" @submit.prevent="add">
            <input
              v-model="memoText"
              type="text"
              required
              maxlength="60"
              placeholder="记录日程、灵感或提醒..."
              class="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <button
              type="submit"
              class="shrink-0 rounded-xl bg-blue-600 px-3 py-2 text-xs font-medium text-white shadow-sm transition-all hover:bg-blue-500"
            >
              添加
            </button>
          </form>

          <div class="max-h-64 flex-1 space-y-2 overflow-y-auto pr-1">
            <div
              v-for="memo in selectedMemos"
              :key="memo.id"
              class="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/80"
            >
              <button
                type="button"
                class="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                @click="toggle(memo.id)"
              >
                <span
                  :class="[
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-md border',
                    memo.done
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-zinc-300 dark:border-zinc-700',
                  ]"
                >
                  <Check v-if="memo.done" class="h-3 w-3" />
                </span>
                <span
                  :class="[
                    'truncate text-xs',
                    memo.done ? 'text-zinc-400 line-through' : 'text-zinc-800 dark:text-zinc-200',
                  ]"
                >
                  {{ memo.text }}
                </span>
              </button>
              <button
                type="button"
                aria-label="删除备忘"
                class="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-red-500/10 hover:text-red-500 print:hidden"
                @click="remove(memo.id)"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>

            <div
              v-if="selectedMemos.length === 0"
              class="py-8 text-center text-xs text-zinc-400 dark:text-zinc-500"
            >
              当天暂无日程或备忘记录
            </div>
          </div>
        </div>

        <div
          class="rounded-2xl border border-zinc-200/85 bg-white/80 p-5 shadow-sm backdrop-blur-md dark:border-zinc-800/90 dark:bg-zinc-900/70"
        >
          <div class="mb-3 flex items-center gap-2">
            <CalendarClock class="h-4 w-4 text-amber-500" />
            <h2
              class="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
            >
              近期日程与倒数
            </h2>
          </div>
          <div v-if="upcomingMemos.length === 0" class="text-xs text-zinc-400 dark:text-zinc-500">
            暂无待办日程，可在上方为任意日期添加提醒。
          </div>
          <div v-else class="space-y-2 text-xs">
            <button
              v-for="item in upcomingMemos"
              :key="`${item.dateKey}-${item.memo.id}`"
              type="button"
              class="flex w-full items-center justify-between gap-2 rounded-xl p-2 text-left transition-colors hover:bg-zinc-100/80 dark:hover:bg-zinc-800/70"
              @click="selectDay(item.dateKey)"
            >
              <span class="truncate text-zinc-700 dark:text-zinc-300">{{ item.memo.text }}</span>
              <span class="shrink-0 font-mono text-[11px] text-blue-600 dark:text-blue-400">
                {{ item.dateKey.slice(5) }} · {{ getRelativeDayLabel(parseDateKey(item.dateKey)) }}
              </span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
