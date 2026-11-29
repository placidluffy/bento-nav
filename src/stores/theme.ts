import { reactive } from 'vue';
import { THEME_KEY, type ThemeMode } from '@/lib/schema';

export const themeState = reactive<{
  mode: ThemeMode;
  effective: 'light' | 'dark';
}>({
  mode: 'system',
  effective: 'light',
});

let mediaQuery: MediaQueryList | null = null;
let listening = false;

function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

function applyClass(effective: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', effective === 'dark');
  root.style.colorScheme = effective;
  themeState.effective = effective;
}

export function applyTheme(mode: ThemeMode): void {
  themeState.mode = mode;
  applyClass(mode === 'dark' || (mode === 'system' && systemPrefersDark()) ? 'dark' : 'light');
}

export function readStoredTheme(): ThemeMode | null {
  if (typeof window === 'undefined') return null;
  const value = window.localStorage.getItem(THEME_KEY);
  return value === 'light' || value === 'dark' || value === 'system' ? value : null;
}

export function persistTheme(mode: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_KEY, mode);
  } catch {
    // 隐私模式下忽略
  }
}

export function initTheme(fallback: ThemeMode = 'system'): void {
  const stored = readStoredTheme();
  applyTheme(stored || fallback);
  if (!stored) persistTheme(fallback);

  if (!listening && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    listening = true;
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', () => {
      if (themeState.mode === 'system') applyTheme('system');
    });
  }
}

export function setTheme(mode: ThemeMode): void {
  applyTheme(mode);
  persistTheme(mode);
}

export function toggleTheme(): ThemeMode {
  const next: ThemeMode = themeState.effective === 'dark' ? 'light' : 'dark';
  setTheme(next);
  return next;
}
