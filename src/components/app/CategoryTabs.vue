<script setup lang="ts">
import { FolderCog } from '@lucide/vue';
import type { Category } from '@/lib/schema';

defineProps<{
  categories: Category[];
  current: string;
  counts: Record<string, number>;
}>();

defineEmits<{
  select: [id: string];
  manage: [];
}>();
</script>

<template>
  <div class="flex items-center gap-2 overflow-x-auto py-1 no-scrollbar">
    <div class="flex items-center gap-2">
      <button
        v-for="category in categories"
        :key="category.id"
        type="button"
        :class="[
          'flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all',
          category.id === current
            ? 'bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-900'
            : 'border border-zinc-200/90 bg-white/80 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200',
        ]"
        @click="$emit('select', category.id)"
      >
        <span>{{ category.name }}</span>
        <span class="font-mono text-[10px] opacity-60">{{ counts[category.id] || 0 }}</span>
      </button>
    </div>

    <button
      type="button"
      title="管理文件夹（新建、重命名、排序与删除）"
      class="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-zinc-300 bg-white/50 px-3 py-1.5 text-xs font-medium text-zinc-500 transition-all hover:bg-white hover:text-blue-600 dark:border-zinc-700 dark:bg-zinc-900/40 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-blue-400"
      @click="$emit('manage')"
    >
      <FolderCog class="h-3.5 w-3.5" />
      <span>管理文件夹</span>
    </button>
  </div>
</template>
