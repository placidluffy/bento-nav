<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue';
import { SearchX } from '@lucide/vue';
import AppHeader from './AppHeader.vue';
import BookmarkCard from './BookmarkCard.vue';
import CategoryTabs from './CategoryTabs.vue';
import PinnedGrid from './PinnedGrid.vue';
import SearchBar from './SearchBar.vue';
import ToastHost from './ToastHost.vue';
import {
  addCategory,
  addLink,
  categoryCount,
  clearSearch,
  deleteCategory,
  deleteLink,
  importFromJson,
  initNavStore,
  moveCategory,
  navState,
  pinnedLinks,
  renameCategory,
  reorderLinks,
  resetData,
  setCategory,
  setDefaultEngine,
  setSearchQuery,
  setThemePreference,
  toggleEditMode,
  updateLink,
  visibleLinks,
} from '@/stores/nav';
import { initTheme, setTheme, themeState, toggleTheme } from '@/stores/theme';
import { initSync, resolveConflict, saveSyncToken, syncState } from '@/stores/sync';
import { showToast } from '@/stores/ui';
import { formatClock, formatDateLabel, getGreeting } from '@/lib/date';
import { getEngine } from '@/lib/engines';
import type { LinkItem } from '@/lib/schema';

// 弹窗按需加载：进入应用时只加载首屏需要的组件。
const BookmarkModal = defineAsyncComponent(() => import('./BookmarkModal.vue'));
const CategoryModal = defineAsyncComponent(() => import('./CategoryModal.vue'));
const ConfigModal = defineAsyncComponent(() => import('./ConfigModal.vue'));

const syncMode = import.meta.env.PUBLIC_SYNC_MODE || 'local';

const now = ref(new Date());
const time = computed(() => formatClock(now.value));
const dateLabel = computed(() => formatDateLabel(now.value));
const greeting = computed(() => getGreeting(now.value));

const filtered = computed(() => visibleLinks());
const pinned = computed(() => pinnedLinks());
const counts = computed<Record<string, number>>(() => {
  const result: Record<string, number> = {};
  for (const category of navState.data.categories) {
    result[category.id] = categoryCount(category.id);
  }
  return result;
});
const editableCategories = computed(() =>
  navState.data.categories.filter((category) => category.id !== 'all'),
);
const searchRef = ref<InstanceType<typeof SearchBar> | null>(null);
const draggedId = ref<string | null>(null);

const bookmarkOpen = ref(false);
const editingLink = ref<LinkItem | null>(null);
const categoryOpen = ref(false);
const configOpen = ref(false);
const configError = ref('');
const configSuccess = ref('');

let clockTimer: number | undefined;

function updateSearch(value: string) {
  setSearchQuery(value);
}

function openAdd() {
  editingLink.value = null;
  bookmarkOpen.value = true;
}

function openEdit(link: LinkItem) {
  editingLink.value = link;
  bookmarkOpen.value = true;
}

function handleSave(payload: {
  title: string;
  url: string;
  desc: string;
  categoryId: string;
  icon: string;
  pinned: boolean;
}) {
  if (editingLink.value) {
    updateLink(editingLink.value.id, payload);
    showToast('书签已更新');
  } else {
    addLink(payload);
    showToast('新书签已添加');
  }
  bookmarkOpen.value = false;
  editingLink.value = null;
}

function handleDelete(link: LinkItem) {
  if (!window.confirm(`确定删除「${link.title}」吗？`)) return;
  deleteLink(link.id);
  showToast('已删除该书签');
}

function handleToggleTheme() {
  const mode = toggleTheme();
  setThemePreference(mode);
  showToast(mode === 'dark' ? '已切换至深色模式' : '已切换至浅色模式');
}

function handleSelectEngine(id: string) {
  setDefaultEngine(id);
  showToast(`默认搜索引擎已切换为 ${getEngine(id).name}`);
}

function openConfig() {
  configError.value = '';
  configSuccess.value = '';
  configOpen.value = true;
}

function openCategories() {
  categoryOpen.value = true;
}

function handleCategoryAdd(name: string) {
  const category = addCategory(name);
  if (category) showToast('已新建文件夹');
}

function handleCategoryRename(id: string, name: string) {
  renameCategory(id, name);
  showToast('文件夹已重命名');
}

function handleCategoryMove(id: string, direction: -1 | 1) {
  moveCategory(id, direction);
}

function handleCategoryDelete(id: string) {
  const ok = deleteCategory(id);
  if (ok) showToast('文件夹已删除，书签已迁移');
  else showToast('至少需要保留一个分类');
}

function handleImport(text: string) {
  const result = importFromJson(text);
  if (!result.ok) {
    configError.value = result.error || '导入失败';
    configSuccess.value = '';
    return;
  }
  setTheme(navState.data.settings.theme);
  configError.value = '';
  configSuccess.value = '导入成功，正在应用...';
  showToast('配置导入并应用成功');
  window.setTimeout(() => {
    configOpen.value = false;
    configSuccess.value = '';
  }, 500);
}

function handleReset() {
  resetData();
  setTheme(navState.data.settings.theme);
  configOpen.value = false;
  configError.value = '';
  showToast('已恢复默认预设数据');
}

function onDragStart(event: DragEvent, id: string) {
  if (!navState.isEditMode || navState.searchQuery.trim()) {
    event.preventDefault();
    return;
  }
  draggedId.value = id;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', id);
  }
}

function onDragOver(event: DragEvent) {
  if (!navState.isEditMode) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
}

function onDrop(event: DragEvent, targetId: string) {
  event.preventDefault();
  if (!navState.isEditMode || !draggedId.value || navState.searchQuery.trim()) return;
  if (draggedId.value !== targetId) reorderLinks(draggedId.value, targetId);
  draggedId.value = null;
}

function onDragEnd() {
  draggedId.value = null;
}

function closeModals() {
  bookmarkOpen.value = false;
  categoryOpen.value = false;
  configOpen.value = false;
  editingLink.value = null;
}

function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null;
  const tag = target?.tagName?.toLowerCase();
  const isInput =
    tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(target?.isContentEditable);

  if (event.key === 'Escape') {
    if (bookmarkOpen.value || categoryOpen.value || configOpen.value) {
      closeModals();
      return;
    }
    if (navState.searchQuery) clearSearch();
    return;
  }

  if (bookmarkOpen.value || categoryOpen.value || configOpen.value) return;

  if (
    ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') ||
    (!isInput && event.key === '/')
  ) {
    event.preventDefault();
    searchRef.value?.focus();
    return;
  }

  if (!isInput && !event.metaKey && !event.ctrlKey && !event.altKey && /^[1-9]$/.test(event.key)) {
    const index = Number.parseInt(event.key, 10) - 1;
    const link = pinned.value[index];
    if (link) window.open(link.url, '_blank', 'noopener,noreferrer');
  }
}

onMounted(() => {
  initNavStore();
  initTheme(navState.data.settings.theme);
  initSync();
  document.getElementById('app-skeleton')?.remove();
  now.value = new Date();
  clockTimer = window.setInterval(() => {
    now.value = new Date();
  }, 1000);
  document.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  if (clockTimer) window.clearInterval(clockTimer);
  document.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <div
    class="mx-auto flex min-h-screen w-full max-w-[1200px] flex-col px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
  >
    <AppHeader
      :time="time"
      :date-label="dateLabel"
      :greeting="greeting"
      :is-edit-mode="navState.isEditMode"
      :theme-effective="themeState.effective"
      :save-state="navState.saveState"
      @add="openAdd"
      @toggle-edit="toggleEditMode"
      @open-config="openConfig"
      @toggle-theme="handleToggleTheme"
    />

    <div
      v-if="navState.recovered"
      class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300"
    >
      <span>本地数据读取失败，已加载默认数据；原始内容已备份到浏览器。</span>
      <button class="font-medium underline underline-offset-2" @click="navState.recovered = false">
        知道了
      </button>
    </div>

    <div
      v-if="syncState.status === 'conflict'"
      class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-xs text-blue-700 dark:text-blue-300"
    >
      <span>{{ syncState.message }}</span>
      <div class="flex items-center gap-2">
        <button
          class="rounded-lg bg-blue-600 px-2.5 py-1 font-medium text-white"
          @click="resolveConflict('cloud')"
        >
          使用云端
        </button>
        <button
          class="rounded-lg border border-blue-500/30 px-2.5 py-1 font-medium"
          @click="resolveConflict('local')"
        >
          保留本地并上传
        </button>
      </div>
    </div>
    <div
      v-else-if="syncState.status === 'error' || syncState.status === 'offline'"
      class="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-xs text-red-600 dark:text-red-400"
    >
      <span>同步提示：{{ syncState.message }}</span>
      <span class="text-[10px] opacity-70">本地编辑不受影响</span>
    </div>

    <SearchBar
      ref="searchRef"
      :model-value="navState.searchQuery"
      :engine-id="navState.data.settings.defaultEngine"
      :result-count="filtered.length"
      @update:model-value="updateSearch"
      @select-engine="handleSelectEngine"
    />

    <PinnedGrid v-if="pinned.length && !navState.searchQuery.trim()" :links="pinned" />

    <main class="flex-1">
      <div class="mb-5 flex items-center justify-between gap-4">
        <CategoryTabs
          :categories="navState.data.categories"
          :current="navState.currentCategory"
          :counts="counts"
          @select="setCategory"
          @manage="openCategories"
        />
        <div
          v-if="navState.isEditMode"
          class="hidden shrink-0 items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 sm:flex dark:text-amber-400"
        >
          <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500"></span>
          编辑模式：可拖拽排序或修改卡片
        </div>
      </div>

      <div v-if="filtered.length > 0" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <BookmarkCard
          v-for="link in filtered"
          :key="link.id"
          :link="link"
          :is-edit-mode="navState.isEditMode"
          :is-dragging="draggedId === link.id"
          @edit="openEdit(link)"
          @delete="handleDelete(link)"
          @dragstart="onDragStart($event, link.id)"
          @dragover="onDragOver"
          @drop="onDrop($event, link.id)"
          @dragend="onDragEnd"
        />
      </div>

      <div v-else class="flex flex-col items-center justify-center py-16 text-center">
        <div
          class="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-200/70 text-zinc-400 dark:bg-zinc-800/70"
        >
          <SearchX class="h-6 w-6" />
        </div>
        <p class="text-sm font-medium text-zinc-700 dark:text-zinc-300">未找到匹配的导航书签</p>
        <p class="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          你可以按 Enter 直接在外部搜索引擎查找，或点击右上角新增书签
        </p>
      </div>
    </main>

    <BookmarkModal
      v-if="bookmarkOpen"
      :open="true"
      :link="editingLink"
      :categories="editableCategories"
      @close="bookmarkOpen = false"
      @save="handleSave"
    />
    <CategoryModal
      v-if="categoryOpen"
      :open="true"
      :categories="editableCategories"
      :counts="counts"
      @close="categoryOpen = false"
      @add="handleCategoryAdd"
      @rename="handleCategoryRename"
      @move="handleCategoryMove"
      @delete="handleCategoryDelete"
    />
    <ConfigModal
      v-if="configOpen"
      :open="true"
      :data="navState.data"
      :error="configError"
      :success="configSuccess"
      :sync-mode="syncMode"
      :sync-message="syncState.message"
      :has-token="syncState.hasToken"
      @close="configOpen = false"
      @import="handleImport"
      @reset="handleReset"
      @save-token="saveSyncToken"
    />
    <ToastHost />
  </div>
</template>
