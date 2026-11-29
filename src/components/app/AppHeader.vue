<script setup lang="ts">
import { Calendar, Database, Moon, Plus, SlidersHorizontal, Sun } from '@lucide/vue';
import type { SaveState } from '@/stores/nav';

defineProps<{
  time: string;
  dateLabel: string;
  greeting: string;
  isEditMode: boolean;
  themeEffective: 'light' | 'dark';
  saveState: SaveState;
}>();

defineEmits<{
  add: [];
  toggleEdit: [];
  openConfig: [];
  toggleTheme: [];
}>();

const base = import.meta.env.BASE_URL;
const calendarHref = `${base}calendar/`;
</script>

<template>
  <header class="mb-8 flex flex-wrap items-center justify-between gap-4 sm:mb-12">
    <div class="flex items-baseline gap-4">
      <div
        class="select-none font-mono text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50"
        aria-label="当前时间"
      >
        {{ time }}
      </div>
      <div
        class="flex flex-wrap items-center gap-2 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400"
      >
        <span>{{ dateLabel }}</span>
        <a
          :href="calendarHref"
          target="_blank"
          rel="noopener noreferrer"
          title="在新标签页打开日历"
          class="inline-flex items-center gap-1 rounded-lg border border-zinc-200/90 bg-white/80 px-2 py-1 text-xs font-medium text-zinc-600 shadow-sm backdrop-blur-md transition-all hover:border-blue-400 hover:text-blue-600 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
        >
          <Calendar class="h-3.5 w-3.5 text-blue-500" />
          <span class="hidden text-[11px] md:inline">日历</span>
        </a>
        <span class="hidden text-zinc-300 sm:inline dark:text-zinc-700">•</span>
        <span class="font-medium text-zinc-600 dark:text-zinc-300">{{ greeting }}</span>
        <span
          v-if="saveState === 'error'"
          class="rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-medium text-red-600 dark:text-red-400"
        >
          保存失败
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        title="添加新书签"
        class="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white/80 px-3 py-2 text-xs font-medium text-zinc-700 shadow-sm transition-all hover:border-zinc-300 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:border-zinc-700"
        @click="$emit('add')"
      >
        <Plus class="h-4 w-4 text-blue-500" />
        <span class="hidden sm:inline">添加</span>
      </button>

      <button
        type="button"
        title="切换编辑/排序模式"
        :class="[
          'flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium shadow-sm transition-all active:scale-95',
          isEditMode
            ? 'border-amber-500/60 bg-amber-500/10 text-amber-600 dark:text-amber-400'
            : 'border-zinc-200 bg-white/80 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:border-zinc-700',
        ]"
        @click="$emit('toggleEdit')"
      >
        <SlidersHorizontal class="h-4 w-4" />
        <span class="hidden sm:inline">{{ isEditMode ? '完成' : '编辑' }}</span>
      </button>

      <button
        type="button"
        title="配置备份与恢复 (JSON)"
        class="rounded-xl border border-zinc-200 bg-white/80 p-2 text-zinc-600 shadow-sm transition-all hover:border-zinc-300 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300 dark:hover:border-zinc-700"
        @click="$emit('openConfig')"
      >
        <Database class="h-4 w-4" />
      </button>

      <button
        type="button"
        title="切换深色/浅色主题"
        class="rounded-xl border border-zinc-200 bg-white/80 p-2 text-zinc-600 shadow-sm transition-all hover:border-zinc-300 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300 dark:hover:border-zinc-700"
        @click="$emit('toggleTheme')"
      >
        <Sun v-if="themeEffective === 'dark'" class="h-4 w-4 text-amber-400" />
        <Moon v-else class="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
      </button>
    </div>
  </header>
</template>
