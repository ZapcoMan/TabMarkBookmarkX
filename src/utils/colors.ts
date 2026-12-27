export interface ColorPair {
  primary: [number, number, number];
  secondary: [number, number, number];
}

const FALLBACK_COLORS: ColorPair = { primary: [200, 200, 200], secondary: [220, 220, 220] };

export function extractColorsFromImage(img: HTMLImageElement): ColorPair {
  try {
    const canvas = document.createElement('canvas');
    const size = 32;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return FALLBACK_COLORS;
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let r2 = 0;
    let g2 = 0;
    let b2 = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 40) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r > 245 && g > 245 && b > 245) continue;
      if (r < 12 && g < 12 && b < 12) continue;
      count += 1;
      if (count % 2 === 0) {
        rSum += r;
        gSum += g;
        bSum += b;
      } else {
        r2 += r;
        g2 += g;
        b2 += b;
      }
    }
    if (count === 0) return FALLBACK_COLORS;
    const n1 = Math.ceil(count / 2);
    const n2 = Math.floor(count / 2) || 1;
    return {
      primary: [Math.round(rSum / n1), Math.round(gSum / n1), Math.round(bSum / n1)],
      secondary: [Math.round(r2 / n2), Math.round(g2 / n2), Math.round(b2 / n2)],
    };
  } catch {
    return FALLBACK_COLORS;
  }
}

export function adjustColor(r: number, g: number, b: number, amount: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, v + amount));
  return `${clamp(r)}, ${clamp(g)}, ${clamp(b)}`;
}

export function getCardGradientStyle(colors: ColorPair, isDark: boolean): Record<string, string> {
  const alpha = isDark ? 0.18 : 0.1;
  const primary = adjustColor(colors.primary[0], colors.primary[1], colors.primary[2], 0);
  const secondary = adjustColor(colors.secondary[0], colors.secondary[1], colors.secondary[2], 0);
  return {
    background: `linear-gradient(135deg, rgba(${primary}, ${alpha}), rgba(${secondary}, ${alpha + 0.02}))`,
    borderColor: `rgba(${primary}, ${isDark ? 0.35 : 0.2})`,
  };
}

interface ColorCacheEntry {
  pair: ColorPair;
  ts: number;
}

interface ColorCacheShape {
  colors: Record<string, ColorCacheEntry>;
}

const CACHE_KEY = 'bookmark-colors-v2';
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 1500;
const FLUSH_DELAY = 200;

// 整张颜色缓存只解析一次并常驻内存，写入经 debounce 合并后批量落盘，
// 避免每张卡片都全量读写一次 JSON
let cache: ColorCacheShape | null = null;
let flushTimer: ReturnType<typeof setTimeout> | undefined;

function hasLocalStorage(): boolean {
  try {
    return typeof localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function loadCache(): ColorCacheShape {
  if (cache) return cache;
  cache = { colors: {} };
  if (!hasLocalStorage()) return cache;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ColorCacheShape> | null;
      if (parsed && typeof parsed === 'object' && parsed.colors && typeof parsed.colors === 'object') {
        cache = { colors: parsed.colors };
      }
    }
  } catch {
    cache = { colors: {} };
  }
  return cache;
}

function flushCache(): void {
  if (flushTimer !== undefined) {
    clearTimeout(flushTimer);
    flushTimer = undefined;
  }
  if (!cache || !hasLocalStorage()) return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore quota errors
  }
}

function scheduleFlush(): void {
  if (!hasLocalStorage()) return;
  if (flushTimer !== undefined) clearTimeout(flushTimer);
  flushTimer = setTimeout(flushCache, FLUSH_DELAY);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushCache);
}

export function getCachedColors(bookmarkId: string): ColorPair | null {
  const store = loadCache();
  const entry = store.colors[bookmarkId];
  if (!entry || Date.now() - entry.ts > CACHE_TTL) return null;
  return entry.pair;
}

export function setCachedColors(bookmarkId: string, pair: ColorPair): void {
  const store = loadCache();
  const existing = Object.keys(store.colors);
  if (!(bookmarkId in store.colors) && existing.length >= MAX_CACHE_ENTRIES) {
    // 超限时淘汰最早写入的条目
    for (const key of existing.slice(0, existing.length - MAX_CACHE_ENTRIES + 1)) {
      delete store.colors[key];
    }
  }
  store.colors[bookmarkId] = { pair, ts: Date.now() };
  scheduleFlush();
}

/** 立即将内存中的颜色缓存落盘（页面隐藏/卸载前调用） */
export function flushCachedColors(): void {
  flushCache();
}
