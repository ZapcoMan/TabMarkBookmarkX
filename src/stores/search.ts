import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import {
  ALL_ENGINES,
  getDefaultEngine,
  loadCustomEngines,
  loadEnabledEngines,
  saveCustomEngines,
  saveEnabledEngines,
  setDefaultEngine,
} from '@/shared/search-engines';
import type { CustomEngine, SearchEngine } from '@/shared/types';
import { setLocal } from '@/shared/storage';

export const useSearchStore = defineStore('search', () => {
  const selectedEngine = ref<SearchEngine>(ALL_ENGINES[0]);
  const enabledEngines = ref<SearchEngine[]>([]);
  const customEngines = ref<CustomEngine[]>([]);
  const initialized = ref(false);

  const allEngines = computed<SearchEngine[]>(() => [...ALL_ENGINES, ...customEngines.value]);

  function load(): void {
    customEngines.value = loadCustomEngines();
    enabledEngines.value = loadEnabledEngines();
    selectedEngine.value = getDefaultEngine();
    void setLocal({ selectedSearchEngine: selectedEngine.value.name });
    initialized.value = true;
  }

  function setDefault(engine: SearchEngine): void {
    selectedEngine.value = engine;
    setDefaultEngine(engine.name);
    // 同步到 chrome.storage.local，供悬浮球 content script 读取（宿主 localStorage 不可跨上下文访问）
    void setLocal({ selectedSearchEngine: engine.name });
  }

  function toggleEngine(engine: SearchEngine, enabled: boolean): void {
    const name = engine.name;
    let next = enabledEngines.value.filter((item) => item.name !== name);
    if (enabled) {
      next = [...next, engine];
      if (next.length === 1) selectedEngine.value = engine;
    } else {
      if (selectedEngine.value.name === name) {
        const fallback = loadEnabledEngines().find((item) => item.name !== name) ?? ALL_ENGINES[0];
        setDefault(fallback);
      }
    }
    enabledEngines.value = next;
    saveEnabledEngines(next);
    selectedEngine.value = getDefaultEngine();
  }

  function isEnabled(name: string): boolean {
    return enabledEngines.value.some((engine) => engine.name === name);
  }

  function addCustomEngine(input: { label: string; url: string; icon?: string }): CustomEngine {
    const name = `custom_${Date.now()}`;
    const domain = input.url.replace(/^https?:\/\//, '').split('/')[0]?.split('?')[0] ?? '';
    const engine: CustomEngine = {
      name,
      labelKey: '',
      label: input.label.trim(),
      url: input.url.trim(),
      icon: input.icon?.trim() || `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
      category: 'ai',
      isCustom: true,
      customId: name,
    };
    customEngines.value = [...customEngines.value, engine];
    saveCustomEngines(customEngines.value);
    enabledEngines.value = [...enabledEngines.value, engine];
    saveEnabledEngines(enabledEngines.value);
    return engine;
  }

  function removeCustomEngine(name: string): void {
    customEngines.value = customEngines.value.filter((engine) => engine.name !== name);
    saveCustomEngines(customEngines.value);
    enabledEngines.value = enabledEngines.value.filter((engine) => engine.name !== name);
    saveEnabledEngines(enabledEngines.value);
    if (selectedEngine.value.name === name) {
      setDefault(ALL_ENGINES[0]);
    }
  }

  return {
    selectedEngine,
    enabledEngines,
    customEngines,
    initialized,
    allEngines,
    load,
    setDefault,
    toggleEngine,
    isEnabled,
    addCustomEngine,
    removeCustomEngine,
  };
});
