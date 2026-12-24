import { defineStore } from 'pinia';
import { reactive, ref } from 'vue';
import { SYNC_DEFAULTS } from '@/shared/constants';
import { getSyncAll, setSync } from '@/shared/storage';
import type { SyncSettings } from '@/shared/types';

export const useSettingsStore = defineStore('settings', () => {
  const settings = reactive<SyncSettings>({ ...SYNC_DEFAULTS });
  const loaded = ref(false);

  async function load(): Promise<void> {
    const all = await getSyncAll();
    Object.assign(settings, all);
    loaded.value = true;
  }

  async function update<K extends keyof SyncSettings>(key: K, value: SyncSettings[K]): Promise<void> {
    settings[key] = value;
    await setSync({ [key]: value } as Partial<SyncSettings>);
  }

  async function updateMany(patch: Partial<SyncSettings>): Promise<void> {
    Object.assign(settings, patch);
    await setSync(patch);
  }

  return { settings, loaded, load, update, updateMany };
});
