<script setup lang="ts">
import { ref, watch } from 'vue';
import { Copy, Database, Download, KeyRound, RotateCcw, Upload, X } from '@lucide/vue';
import type { NavData } from '@/lib/schema';
import { getSyncToken } from '@/lib/storage/remote';

const props = defineProps<{
  open: boolean;
  data: NavData;
  error?: string;
  success?: string;
  syncMode?: string;
  syncMessage?: string;
  hasToken?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  import: [text: string];
  reset: [];
  'save-token': [token: string];
}>();

const text = ref('');
const copied = ref(false);
const token = ref('');

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    text.value = JSON.stringify(props.data, null, 2);
    token.value = getSyncToken();
    copied.value = false;
  },
  { immediate: true },
);

function download() {
  const blob = new Blob([JSON.stringify(props.data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `bento-nav-backup-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function copy() {
  try {
    await navigator.clipboard.writeText(text.value);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text.value;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
  }
  copied.value = true;
  window.setTimeout(() => (copied.value = false), 1600);
}

function reset() {
  if (window.confirm('确定恢复默认预设数据吗？当前数据会先写入本地备份。')) {
    emit('reset');
  }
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
        aria-labelledby="config-modal-title"
        class="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div
          class="flex items-center justify-between border-b border-zinc-100 px-5 py-4 dark:border-zinc-800"
        >
          <div class="flex items-center gap-2">
            <Database class="h-4 w-4 text-blue-500" />
            <h3
              id="config-modal-title"
              class="text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              配置备份与 JSON 同步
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
          <p class="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            所有导航数据与日历备忘均自动保存在当前浏览器的
            <code
              class="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[11px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              >localStorage</code
            >
            中。你可以导出 JSON 用于跨设备备份或手动编辑。
          </p>

          <div
            v-if="syncMode === 'remote'"
            class="space-y-2 rounded-xl border border-blue-500/20 bg-blue-500/5 p-3"
          >
            <div class="flex items-center gap-2 text-[11px] text-blue-700 dark:text-blue-300">
              <span class="h-1.5 w-1.5 rounded-full bg-blue-500"></span>
              云同步模式：修改会先写入本地，再在后台推送到 /api/state。
            </div>
            <div class="flex items-center gap-2">
              <KeyRound class="h-3.5 w-3.5 shrink-0 text-blue-500" />
              <input
                id="sync-token"
                v-model="token"
                type="password"
                autocomplete="off"
                placeholder="同步令牌（SYNC_TOKEN）"
                class="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono text-[11px] text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
              />
              <button
                type="button"
                class="shrink-0 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-blue-500"
                @click="$emit('save-token', token)"
              >
                保存令牌
              </button>
            </div>
            <p class="text-[10px] text-zinc-500 dark:text-zinc-400">
              {{ syncMessage || '保存在当前浏览器 localStorage，仅用于请求你自己的同步接口。' }}
            </p>
          </div>
          <div v-else class="text-[11px] text-zinc-400 dark:text-zinc-500">
            当前为纯本地模式，不会向任何服务器发送数据。
          </div>

          <textarea
            id="json-textarea"
            v-model="text"
            rows="10"
            spellcheck="false"
            aria-label="配置 JSON"
            class="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 font-mono text-xs text-zinc-800 focus:border-blue-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
          />

          <p v-if="error" class="text-xs text-red-500">{{ error }}</p>
          <p v-if="success" class="text-xs text-emerald-600 dark:text-emerald-400">{{ success }}</p>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="flex items-center gap-1.5 rounded-xl bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                @click="download"
              >
                <Download class="h-3.5 w-3.5" />
                <span>下载 JSON</span>
              </button>
              <button
                type="button"
                class="flex items-center gap-1.5 rounded-xl bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                @click="copy"
              >
                <Copy class="h-3.5 w-3.5" />
                <span>{{ copied ? '已复制' : '复制' }}</span>
              </button>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                class="flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10"
                @click="reset"
              >
                <RotateCcw class="h-3.5 w-3.5" />
                重置默认
              </button>
              <button
                type="button"
                class="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white shadow-sm transition-all hover:bg-blue-500"
                @click="$emit('import', text)"
              >
                <Upload class="h-3.5 w-3.5" />
                导入并应用
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
