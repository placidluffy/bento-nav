<script setup lang="ts">
import { nextTick, reactive, ref, watch } from 'vue';
import { X } from '@lucide/vue';
import type { Category, LinkItem } from '@/lib/schema';

const props = defineProps<{
  open: boolean;
  link: LinkItem | null;
  categories: Category[];
}>();

const emit = defineEmits<{
  close: [];
  save: [
    payload: {
      title: string;
      url: string;
      desc: string;
      categoryId: string;
      icon: string;
      pinned: boolean;
    },
  ];
}>();

const titleInput = ref<HTMLInputElement | null>(null);
const error = ref('');

const form = reactive({
  title: '',
  url: '',
  desc: '',
  categoryId: '',
  icon: '',
  pinned: false,
});

function firstCategoryId(): string {
  return props.categories[0]?.id || 'uncategorized';
}

function populate() {
  error.value = '';
  if (props.link) {
    form.title = props.link.title;
    form.url = props.link.url;
    form.desc = props.link.desc;
    form.categoryId = props.link.categoryId;
    form.icon = props.link.icon;
    form.pinned = props.link.pinned;
  } else {
    form.title = '';
    form.url = '';
    form.desc = '';
    form.categoryId = firstCategoryId();
    form.icon = '';
    form.pinned = false;
  }
}

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    populate();
    nextTick(() => titleInput.value?.focus());
  },
  { immediate: true },
);

watch(
  () => props.link,
  () => {
    if (props.open) populate();
  },
);

function submit() {
  const title = form.title.trim();
  const url = form.url.trim();
  if (!title) {
    error.value = '请填写网站名称';
    return;
  }
  if (!url) {
    error.value = '请填写网站链接';
    return;
  }
  emit('save', {
    title,
    url,
    desc: form.desc.trim(),
    categoryId: form.categoryId || firstCategoryId(),
    icon: form.icon.trim(),
    pinned: form.pinned,
  });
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
        aria-labelledby="bookmark-modal-title"
        class="w-full max-w-md overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div
          class="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800"
        >
          <h3
            id="bookmark-modal-title"
            class="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {{ link ? '编辑书签' : '添加书签' }}
          </h3>
          <button
            type="button"
            aria-label="关闭"
            class="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            @click="$emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <form class="space-y-4 p-5" @submit.prevent="submit">
          <div>
            <label
              for="form-title"
              class="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >网站名称 *</label
            >
            <input
              id="form-title"
              ref="titleInput"
              v-model="form.title"
              type="text"
              required
              maxlength="60"
              placeholder="例如：GitHub"
              class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label
              for="form-url"
              class="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >网站链接 (URL) *</label
            >
            <input
              id="form-url"
              v-model="form.url"
              type="text"
              inputmode="url"
              required
              placeholder="https://github.com"
              class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 font-mono text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label
              for="form-desc"
              class="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >一句话描述</label
            >
            <input
              id="form-desc"
              v-model="form.desc"
              type="text"
              maxlength="120"
              placeholder="全球最大的代码托管与协作平台"
              class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label
                for="form-category"
                class="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                >所属分类</label
              >
              <select
                id="form-category"
                v-model="form.categoryId"
                class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option v-for="category in categories" :key="category.id" :value="category.id">
                  {{ category.name }}
                </option>
              </select>
            </div>
            <div>
              <label
                for="form-icon"
                class="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                >自定义图标 URL</label
              >
              <input
                id="form-icon"
                v-model="form.icon"
                type="text"
                placeholder="留空自动获取"
                class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-sm text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          </div>

          <label class="flex cursor-pointer select-none items-center gap-2.5 pt-1">
            <input
              id="form-pinned"
              v-model="form.pinned"
              type="checkbox"
              class="h-4 w-4 rounded border-zinc-300 text-blue-500 focus:ring-blue-500"
            />
            <span class="text-sm text-zinc-700 dark:text-zinc-300">固定到顶部「高频置顶」区</span>
          </label>

          <p v-if="error" class="text-xs text-red-500">{{ error }}</p>

          <div
            class="flex items-center justify-end gap-2.5 border-t border-zinc-100 pt-3 dark:border-zinc-800"
          >
            <button
              type="button"
              class="rounded-xl px-4 py-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              @click="$emit('close')"
            >
              取消
            </button>
            <button
              type="submit"
              class="rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white shadow-sm shadow-blue-500/20 transition-all hover:bg-blue-500"
            >
              保存书签
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
