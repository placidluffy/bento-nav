<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { getFallbackGradient, getFaviconUrl } from '@/lib/search';
import type { LinkItem } from '@/lib/schema';

const props = withDefaults(
  defineProps<{
    link: LinkItem;
    size?: string;
    textSize?: string;
  }>(),
  {
    size: 'h-10 w-10',
    textSize: 'text-base',
  },
);

const failed = ref(false);
const favicon = computed(() => getFaviconUrl(props.link));
const gradient = computed(() => getFallbackGradient(props.link.title));
const initial = computed(() => (props.link.title || '?').charAt(0).toUpperCase());

watch(
  () => props.link.icon,
  () => {
    failed.value = false;
  },
);
</script>

<template>
  <span
    :class="[
      props.size,
      'relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200/70 bg-zinc-100 dark:border-zinc-700/70 dark:bg-zinc-800/90',
    ]"
  >
    <span
      :class="[
        'flex h-full w-full items-center justify-center bg-gradient-to-br font-semibold text-white',
        props.textSize,
        gradient,
      ]"
      aria-hidden="true"
    >
      {{ initial }}
    </span>
    <img
      v-if="favicon && !failed"
      :src="favicon"
      :alt="`${props.link.title} 图标`"
      width="24"
      height="24"
      loading="lazy"
      decoding="async"
      referrerpolicy="no-referrer"
      class="absolute h-6 w-6 object-contain"
      @error="failed = true"
    />
  </span>
</template>
