<script setup lang="ts">
import { computed } from 'vue';
import { ArrowUpRight, Pencil, Trash2 } from '@lucide/vue';
import FaviconIcon from './FaviconIcon.vue';
import { getDisplayDomain } from '@/lib/search';
import type { LinkItem } from '@/lib/schema';

const props = defineProps<{
  link: LinkItem;
  isEditMode: boolean;
  isDragging?: boolean;
}>();

const emit = defineEmits<{
  edit: [];
  delete: [];
  dragstart: [event: DragEvent];
  dragover: [event: DragEvent];
  drop: [event: DragEvent];
  dragend: [event: DragEvent];
}>();

const subtitle = computed(() => props.link.desc?.trim() || getDisplayDomain(props.link.url));

function onLinkClick(event: MouseEvent) {
  if (props.isEditMode) {
    event.preventDefault();
    emit('edit');
  }
}
</script>

<template>
  <div
    :data-id="link.id"
    :draggable="isEditMode"
    :class="[
      'group relative h-[76px] rounded-2xl border border-zinc-200/85 bg-white/80 shadow-sm backdrop-blur-md transition-all hover:border-zinc-300 hover:bg-white hover:shadow-md dark:border-zinc-800/90 dark:bg-zinc-900/70 dark:hover:border-zinc-700 dark:hover:bg-zinc-900',
      isEditMode ? 'cursor-move ring-1 ring-amber-500/20' : '',
      isDragging ? 'dragging' : '',
    ]"
    @dragstart="emit('dragstart', $event)"
    @dragover.prevent="emit('dragover', $event)"
    @drop.prevent="emit('drop', $event)"
    @dragend="emit('dragend', $event)"
  >
    <a
      :href="link.url"
      target="_blank"
      rel="noopener noreferrer"
      class="flex h-full w-full items-center gap-3.5 px-4"
      @click="onLinkClick"
    >
      <FaviconIcon :link="link" />
      <div class="min-w-0 flex-1 pr-4">
        <div class="flex items-center gap-1.5">
          <h3
            class="truncate text-[15px] font-semibold text-zinc-900 transition-colors group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400"
          >
            {{ link.title }}
          </h3>
          <span
            v-if="link.pinned"
            class="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500"
            title="已置顶"
          />
        </div>
        <p class="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">{{ subtitle }}</p>
      </div>
    </a>

    <div
      v-if="!isEditMode"
      class="pointer-events-none absolute right-3 top-3 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100 dark:text-zinc-500"
    >
      <ArrowUpRight class="h-3.5 w-3.5" />
    </div>

    <div
      v-else
      class="absolute right-2 top-2 flex items-center gap-1 rounded-xl border border-zinc-200 bg-white/95 p-1 shadow-md dark:border-zinc-700 dark:bg-zinc-900/95"
    >
      <button
        type="button"
        title="编辑"
        class="rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-blue-500 dark:text-zinc-300 dark:hover:bg-zinc-800"
        @click.stop.prevent="emit('edit')"
      >
        <Pencil class="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="删除"
        class="rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-red-500/10 hover:text-red-500 dark:text-zinc-300"
        @click.stop.prevent="emit('delete')"
      >
        <Trash2 class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
</template>
