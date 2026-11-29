import { reactive } from 'vue';

interface ToastItem {
  id: number;
  message: string;
}

export const toastState = reactive<{ items: ToastItem[] }>({
  items: [],
});

let nextId = 1;

export function showToast(message: string): void {
  const id = nextId++;
  toastState.items.push({ id, message });
  window.setTimeout(() => {
    const index = toastState.items.findIndex((item) => item.id === id);
    if (index !== -1) toastState.items.splice(index, 1);
  }, 2200);
}
