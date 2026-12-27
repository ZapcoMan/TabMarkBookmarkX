import { SYNC_DEFAULTS, SYNC_KEYS } from './constants';
import type { SyncSettings } from './types';

function hasChromeStorage(): boolean {
  return typeof chrome !== 'undefined' && !!chrome.storage;
}

export async function getSyncAll(): Promise<SyncSettings> {
  if (!hasChromeStorage()) return { ...SYNC_DEFAULTS };
  try {
    const raw = await chrome.storage.sync.get(SYNC_KEYS);
    return { ...SYNC_DEFAULTS, ...(raw as Partial<SyncSettings>) };
  } catch (error) {
    console.warn('[storage] Failed to read sync settings:', error);
    return { ...SYNC_DEFAULTS };
  }
}

export async function getSync<K extends keyof SyncSettings>(key: K): Promise<SyncSettings[K]> {
  if (!hasChromeStorage()) return SYNC_DEFAULTS[key];
  try {
    const raw = await chrome.storage.sync.get(key);
    return (raw[key] as SyncSettings[K] | undefined) ?? SYNC_DEFAULTS[key];
  } catch (error) {
    console.warn(`[storage] Failed to read sync key ${key}:`, error);
    return SYNC_DEFAULTS[key];
  }
}

export async function setSync(patch: Partial<SyncSettings>): Promise<void> {
  if (!hasChromeStorage()) return;
  try {
    await chrome.storage.sync.set(patch);
  } catch (error) {
    console.warn('[storage] Failed to write sync settings:', error);
  }
}

export async function getLocal<T>(key: string, fallback: T): Promise<T> {
  if (!hasChromeStorage()) return fallback;
  try {
    const raw = await chrome.storage.local.get(key);
    return (raw[key] as T | undefined) ?? fallback;
  } catch (error) {
    console.warn(`[storage] Failed to read local key ${key}:`, error);
    return fallback;
  }
}

export async function setLocal(values: Record<string, unknown>): Promise<void> {
  if (!hasChromeStorage()) return;
  try {
    await chrome.storage.local.set(values);
  } catch (error) {
    console.warn('[storage] Failed to write local storage:', error);
  }
}

export async function removeLocal(keys: string[]): Promise<void> {
  if (!hasChromeStorage()) return;
  try {
    await chrome.storage.local.remove(keys);
  } catch (error) {
    console.warn('[storage] Failed to remove local keys:', error);
  }
}

export function readLocalStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    // JSON 解析失败时返回 fallback，而不是把原始字符串误当作 T
    return fallback;
  }
}

export function readLocalStorageString(key: string, fallback = ''): string {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
