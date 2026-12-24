import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { ThemeMode } from '@/shared/types';

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>((localStorage.getItem('theme') as ThemeMode | null) ?? 'auto');
  const systemDark = ref(false);
  const mediaQuery = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
  const resolvedMode = computed<'light' | 'dark'>(() => {
    if (mode.value === 'auto') return systemDark.value ? 'dark' : 'light';
    return mode.value;
  });
  const isDark = computed(() => resolvedMode.value === 'dark');
  let initialized = false;

  function apply(): void {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', resolvedMode.value);
  }

  function setMode(next: ThemeMode): void {
    mode.value = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      // ignore
    }
    apply();
  }

  function init(): void {
    if (initialized) {
      apply();
      return;
    }
    initialized = true;
    systemDark.value = mediaQuery?.matches ?? false;
    apply();
    mediaQuery?.addEventListener('change', (event) => {
      systemDark.value = event.matches;
      if (mode.value === 'auto') apply();
    });
  }

  return { mode, systemDark, resolvedMode, isDark, init, setMode, apply };
});
