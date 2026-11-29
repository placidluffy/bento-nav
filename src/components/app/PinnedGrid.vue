<script setup lang="ts">
import { Pin } from '@lucide/vue';
import FaviconIcon from './FaviconIcon.vue';
import type { LinkItem } from '@/lib/schema';

defineProps<{
  links: LinkItem[];
}>();
</script>

<template>
  <section class="mb-10">
    <div class="mb-3.5 flex items-center justify-between px-1">
      <div class="flex items-center gap-2">
        <Pin class="h-3.5 w-3.5 text-blue-500" />
        <h2 class="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          高频置顶
        </h2>
      </div>
      <span class="hidden text-[11px] text-zinc-400 sm:inline dark:text-zinc-500">
        按数字键
        <kbd class="rounded bg-zinc-200/60 px-1 py-0.5 font-mono dark:bg-zinc-800/80">1-9</kbd>
        快速直达
      </span>
    </div>
    <div class="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8">
      <a
        v-for="(link, index) in links"
        :key="link.id"
        :href="link.url"
        target="_blank"
        rel="noopener noreferrer"
        class="group relative flex flex-col items-center justify-center rounded-2xl border border-zinc-200/80 bg-white/75 p-3 shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-zinc-300 hover:bg-white hover:shadow-md dark:border-zinc-800/90 dark:bg-zinc-900/65 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
      >
        <span
          class="absolute right-2 top-2 font-mono text-[10px] text-zinc-400 transition-colors group-hover:text-blue-500 dark:text-zinc-600"
        >
          {{ index + 1 }}
        </span>
        <FaviconIcon :link="link" size="mb-2 h-10 w-10" text-size="text-sm" />
        <span
          class="w-full truncate text-center text-xs font-medium text-zinc-700 transition-colors group-hover:text-zinc-950 dark:text-zinc-200 dark:group-hover:text-white"
        >
          {{ link.title }}
        </span>
      </a>
    </div>
  </section>
</template>
