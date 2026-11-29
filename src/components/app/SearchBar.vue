<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { ChevronDown, X } from '@lucide/vue';
import { SEARCH_ENGINES, getEngine, searchUrl } from '@/lib/engines';

const props = defineProps<{
  modelValue: string;
  engineId: string;
  resultCount: number;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'select-engine': [id: string];
}>();

const inputEl = ref<HTMLInputElement | null>(null);
const rootEl = ref<HTMLElement | null>(null);
const dropdownOpen = ref(false);

const engine = computed(() => getEngine(props.engineId));
const hasQuery = computed(() => props.modelValue.trim().length > 0);

function update(value: string) {
  emit('update:modelValue', value);
}

function clearSearch() {
  update('');
  inputEl.value?.focus();
}

function chooseEngine(id: string) {
  emit('select-engine', id);
  dropdownOpen.value = false;
  inputEl.value?.focus();
}

function submitSearch() {
  const query = props.modelValue.trim();
  if (!query) return;
  window.open(searchUrl(engine.value, query), '_blank', 'noopener,noreferrer');
}

function onDocumentClick(event: MouseEvent) {
  if (!rootEl.value?.contains(event.target as Node)) dropdownOpen.value = false;
}

function focus() {
  inputEl.value?.focus();
  inputEl.value?.select();
}

function onEscape() {
  clearSearch();
  inputEl.value?.blur();
}

onMounted(() => document.addEventListener('click', onDocumentClick));
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick));

defineExpose({ focus });
</script>

<template>
  <section ref="rootEl" class="relative z-30 mx-auto mb-10 w-full max-w-2xl sm:mb-12">
    <div
      class="relative flex h-[52px] w-full items-center rounded-2xl border border-zinc-200/90 bg-white/90 shadow-lg shadow-zinc-950/5 backdrop-blur-xl transition-all duration-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/15 sm:h-14 dark:border-zinc-800 dark:bg-zinc-900/85 dark:shadow-black/40 dark:focus-within:border-blue-400"
    >
      <div class="relative flex h-full items-center">
        <button
          type="button"
          class="flex h-full items-center gap-2 rounded-l-2xl pl-4 pr-3 text-sm font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
          :aria-expanded="dropdownOpen"
          aria-haspopup="listbox"
          @click.stop="dropdownOpen = !dropdownOpen"
        >
          <span class="flex h-4 w-4 items-center justify-center" v-html="engine.icon" />
          <span class="hidden text-xs font-semibold sm:inline">{{ engine.name }}</span>
          <ChevronDown class="h-3.5 w-3.5 text-zinc-400" />
        </button>
        <div class="h-5 w-px bg-zinc-200 dark:bg-zinc-800" />

        <div
          v-if="dropdownOpen"
          class="absolute left-0 top-[calc(100%+8px)] z-50 w-44 rounded-xl border border-zinc-200 bg-white py-1.5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
          role="listbox"
          aria-label="选择搜索引擎"
        >
          <button
            v-for="item in SEARCH_ENGINES"
            :key="item.id"
            type="button"
            role="option"
            :aria-selected="item.id === engineId"
            class="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
            @click="chooseEngine(item.id)"
          >
            <span class="flex h-4 w-4 items-center justify-center" v-html="item.icon" />
            <span class="flex-1 text-zinc-700 dark:text-zinc-200">{{ item.name }}</span>
            <span v-if="item.id === engineId" class="h-1.5 w-1.5 rounded-full bg-blue-500" />
          </button>
        </div>
      </div>

      <input
        ref="inputEl"
        :value="modelValue"
        type="text"
        autocomplete="off"
        spellcheck="false"
        placeholder="输入关键词实时过滤书签，或按 Enter 网页搜索..."
        class="h-full w-full bg-transparent px-3.5 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none sm:text-base dark:text-zinc-100 dark:placeholder-zinc-500"
        aria-label="搜索书签或网页"
        @input="update(($event.target as HTMLInputElement).value)"
        @keydown.enter="submitSearch"
        @keydown.esc="onEscape"
      />

      <div class="flex items-center gap-2 pr-3.5">
        <button
          v-if="hasQuery"
          type="button"
          title="清空搜索 (Esc)"
          class="rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          @click="clearSearch"
        >
          <X class="h-4 w-4" />
        </button>
        <kbd
          class="hidden select-none items-center gap-0.5 rounded-lg border border-zinc-200 bg-zinc-100 px-2 py-1 font-mono text-[11px] font-medium text-zinc-400 sm:inline-flex dark:border-zinc-700/80 dark:bg-zinc-800/90 dark:text-zinc-500"
        >
          ⌘K
        </kbd>
      </div>
    </div>

    <div
      v-if="hasQuery"
      class="mt-2.5 flex items-center justify-between px-2 text-xs text-zinc-500 dark:text-zinc-400"
    >
      <span>站内匹配到 {{ resultCount }} 个书签</span>
      <span>
        按
        <kbd class="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[10px] dark:bg-zinc-800"
          >Enter</kbd
        >
        使用 <strong class="text-blue-500">{{ engine.name }}</strong> 搜索
      </span>
    </div>
  </section>
</template>
