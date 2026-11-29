<script setup lang="ts">
import { CheckCircle2 } from '@lucide/vue';
import { toastState } from '@/stores/ui';
</script>

<template>
  <div
    class="pointer-events-none fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2"
    aria-live="polite"
    aria-atomic="true"
  >
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="translate-y-1 opacity-0"
    >
      <div
        v-for="toast in toastState.items"
        :key="toast.id"
        class="flex items-center gap-2 rounded-full bg-zinc-900/95 px-4 py-2.5 text-xs font-medium text-white shadow-xl backdrop-blur-md dark:bg-zinc-100/95 dark:text-zinc-900"
      >
        <CheckCircle2 class="h-4 w-4 text-emerald-400 dark:text-emerald-600" />
        <span>{{ toast.message }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>
