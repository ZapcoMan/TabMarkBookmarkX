import { SYNC_DEFAULTS } from '@/shared/constants';
import type { DefaultFolderItem, FixedShortcut, SyncSettings } from '@/shared/types';

/** 数值型设置项的合法范围，与设置页滑杆 min/max 保持一致 */
const NUMBER_RANGES: Partial<Record<keyof SyncSettings, [number, number]>> = {
  bookmarkWidth: [100, 300],
  bookmarkCardHeight: [36, 80],
  bookmarkContainerWidth: [50, 100],
  searchBoxWidth: [320, 800],
};

function isDefaultFolderItem(value: unknown): value is DefaultFolderItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.order === 'number' &&
    Number.isFinite(item.order)
  );
}

function isFixedShortcut(value: unknown): value is FixedShortcut {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string' && typeof item.name === 'string' && typeof item.url === 'string';
}

/**
 * 按 SYNC_DEFAULTS 的类型校验存储中读出的设置项：
 * 类型不符的键直接丢弃（保留默认值），数值项裁剪到合法范围，避免脏数据穿透到界面。
 */
export function sanitizeSyncSettings(raw: Record<string, unknown>): Partial<SyncSettings> {
  const clean: Record<string, unknown> = {};
  for (const key of Object.keys(SYNC_DEFAULTS) as (keyof SyncSettings)[]) {
    if (!(key in raw)) continue;
    const value = raw[key];
    const fallback = SYNC_DEFAULTS[key];
    if (typeof fallback === 'boolean') {
      if (typeof value === 'boolean') clean[key] = value;
    } else if (typeof fallback === 'number') {
      if (typeof value === 'number' && Number.isFinite(value)) {
        const range = NUMBER_RANGES[key];
        clean[key] = range ? Math.min(range[1], Math.max(range[0], value)) : value;
      }
    } else if (typeof fallback === 'string') {
      if (typeof value === 'string') clean[key] = value;
    } else if (Array.isArray(fallback)) {
      if (!Array.isArray(value)) continue;
      if (key === 'blacklist') {
        clean[key] = value.filter((item): item is string => typeof item === 'string');
      } else if (key === 'fixedShortcuts') {
        clean[key] = value.filter(isFixedShortcut);
      } else {
        clean[key] = value;
      }
    } else if (key === 'defaultFolders') {
      if (value && typeof value === 'object' && Array.isArray((value as { items?: unknown }).items)) {
        const items = (value as { items: unknown[] }).items.filter(isDefaultFolderItem);
        clean[key] = { items };
      }
    }
  }
  return clean as Partial<SyncSettings>;
}
