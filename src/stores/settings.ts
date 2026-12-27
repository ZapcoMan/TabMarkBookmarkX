import { defineStore } from 'pinia';
import { reactive, ref } from 'vue';
import { SYNC_DEFAULTS } from '@/shared/constants';
import { sanitizeSyncSettings } from '@/shared/settings-validation';
import { getSyncAll, setSync } from '@/shared/storage';
import type { SyncSettings } from '@/shared/types';

// 滑杆类数值键高频变更，需 debounce 合并写入，避免超出 chrome.storage.sync 写入配额
const SLIDER_KEYS = new Set<string>([
  'bookmarkWidth',
  'bookmarkCardHeight',
  'bookmarkContainerWidth',
  'searchBoxWidth',
]);
const SLIDER_FLUSH_DELAY = 400;

export const useSettingsStore = defineStore('settings', () => {
  const settings = reactive<SyncSettings>({ ...SYNC_DEFAULTS });
  const loaded = ref(false);

  let pendingPatch: Partial<SyncSettings> = {};
  let flushTimer: number | undefined;

  function flushPending(): void {
    if (flushTimer) {
      window.clearTimeout(flushTimer);
      flushTimer = undefined;
    }
    if (Object.keys(pendingPatch).length === 0) return;
    const patch = pendingPatch;
    pendingPatch = {};
    void setSync(patch);
  }

  function scheduleFlush(): void {
    if (flushTimer) window.clearTimeout(flushTimer);
    flushTimer = window.setTimeout(flushPending, SLIDER_FLUSH_DELAY);
  }

  // 页面关闭/隐藏前落盘，避免 debounce 窗口内的设置丢失
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flushPending);
    window.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushPending();
    });
  }

  async function load(): Promise<void> {
    const all = await getSyncAll();
    // 存储中的脏数据（类型不符/超出范围）直接丢弃或裁剪，避免穿透到界面
    const sanitized = sanitizeSyncSettings(all as unknown as Record<string, unknown>);
    Object.assign(settings, sanitized);
    loaded.value = true;
  }

  async function update<K extends keyof SyncSettings>(key: K, value: SyncSettings[K]): Promise<void> {
    const sanitized = sanitizeSyncSettings({ [key]: value } as Record<string, unknown>);
    if (!(key in sanitized)) return;
    const next = sanitized[key] as SyncSettings[K];
    settings[key] = next;
    if (SLIDER_KEYS.has(key)) {
      pendingPatch = { ...pendingPatch, [key]: next };
      scheduleFlush();
      return;
    }
    await setSync({ [key]: next } as Partial<SyncSettings>);
  }

  async function updateMany(patch: Partial<SyncSettings>): Promise<void> {
    const sanitized = sanitizeSyncSettings(patch as Record<string, unknown>);
    Object.assign(settings, sanitized);
    await setSync(sanitized);
  }

  return { settings, loaded, load, update, updateMany };
});
