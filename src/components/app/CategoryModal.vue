<script setup lang="ts">
import { ref, watch } from 'vue';
import { ArrowDown, ArrowUp, Check, Folder, FolderPlus, Trash2, X } from '@lucide/vue';
import type { Category } from '@/lib/schema';

const props = defineProps<{
  open: boolean;
  categories: Category[];
  counts: Record<string, number>;
}>();

const emit = defineEmits<{
  close: [];
  add: [name: string];
  rename: [id: string, name: string];
  move: [id: string, direction: -1 | 1];
  delete: [id: string];
}>();

const newName = ref('');
const error = ref('');
const pendingDeleteId = ref<string | null>(null);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    newName.value = '';
    error.value = '';
    pendingDeleteId.value = null;
  },
);

function addCategory() {
  const name = newName.value.trim();
  if (!name) {
    error.value = '请输入文件夹名称';
    return;
  }
  error.value = '';
  emit('add', name);
  newName.value = '';
}

function renameCategory(id: string, value: string) {
  const name = value.trim();
  if (!name) return;
  emit('rename', id, name);
}

function confirmDelete(id: string) {
  emit('delete', id);
  pendingDeleteId.value = null;
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="presentation"
      @click.self="$emit('close')"
      @keydown.esc.stop="$emit('close')"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-modal-title"
        class="w-full max-w-md overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div
          class="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800"
        >
          <div class="flex items-center gap-2">
            <Folder class="h-4 w-4 text-blue-500" />
            <h3
              id="category-modal-title"
              class="text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              文件夹管理
            </h3>
          </div>
          <button
            type="button"
            aria-label="关闭"
            class="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            @click="$emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <div class="space-y-4 p-5">
          <form class="flex items-center gap-2" @submit.prevent="addCategory">
            <input
              id="new-category-name"
              v-model="newName"
              type="text"
              maxlength="20"
              placeholder="输入新文件夹名称..."
              class="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <button
              type="submit"
              class="flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition-all hover:bg-blue-500"
            >
              <FolderPlus class="h-3.5 w-3.5" />
              <span>新建</span>
            </button>
          </form>
          <p v-if="error" class="text-xs text-red-500">{{ error }}</p>

          <div class="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            <div
              v-for="category in categories"
              :key="category.id"
              class="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/80"
            >
              <div class="flex min-w-0 flex-1 items-center gap-2">
                <Folder class="h-4 w-4 shrink-0 text-blue-500" />
                <input
                  :value="category.name"
                  type="text"
                  maxlength="20"
                  :aria-label="`重命名 ${category.name}`"
                  class="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-xs text-zinc-800 focus:border-blue-500 focus:bg-white focus:outline-none dark:text-zinc-200 dark:focus:bg-zinc-900"
                  @change="renameCategory(category.id, ($event.target as HTMLInputElement).value)"
                  @keydown.enter="($event.target as HTMLInputElement).blur()"
                />
                <span class="shrink-0 font-mono text-[10px] text-zinc-400">{{
                  counts[category.id] || 0
                }}</span>
              </div>

              <div
                v-if="pendingDeleteId !== category.id"
                class="flex shrink-0 items-center gap-0.5"
              >
                <button
                  type="button"
                  title="上移"
                  aria-label="上移"
                  class="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                  @click="$emit('move', category.id, -1)"
                >
                  <ArrowUp class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="下移"
                  aria-label="下移"
                  class="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                  @click="$emit('move', category.id, 1)"
                >
                  <ArrowDown class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="删除"
                  aria-label="删除"
                  class="rounded-lg p-1 text-zinc-400 hover:bg-red-500/10 hover:text-red-500"
                  @click="pendingDeleteId = category.id"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>

              <div v-else class="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  class="rounded-lg bg-red-500 px-2 py-1 text-[10px] font-medium text-white"
                  @click="confirmDelete(category.id)"
                >
                  确认
                </button>
                <button
                  type="button"
                  class="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                  aria-label="取消删除"
                  @click="pendingDeleteId = null"
                >
                  <X class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p v-if="categories.length === 0" class="py-6 text-center text-xs text-zinc-400">
              还没有可管理的文件夹
            </p>
          </div>

          <p class="text-[11px] leading-relaxed text-zinc-400 dark:text-zinc-500">
            <Check class="mr-1 inline h-3 w-3" />
            删除文件夹时，其内部书签会自动迁移至首个可用文件夹，不会丢失数据。
          </p>
        </div>
      </div>
    </div>
  </Teleport>
</template>
