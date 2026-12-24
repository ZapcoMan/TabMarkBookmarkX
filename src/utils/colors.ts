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

interface ColorCacheShape {
  colors: Record<string, { pair: ColorPair; ts: number }>;
}

const CACHE_KEY = 'bookmark-colors-v2';
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000;

export function getCachedColors(bookmarkId: string): ColorPair | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ColorCacheShape;
    const entry = parsed.colors?.[bookmarkId];
    if (!entry || Date.now() - entry.ts > CACHE_TTL) return null;
    return entry.pair;
  } catch {
    return null;
  }
}

export function setCachedColors(bookmarkId: string, pair: ColorPair): void {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    let parsed: ColorCacheShape = { colors: {} };
    if (raw) {
      try {
        parsed = JSON.parse(raw) as ColorCacheShape;
        if (!parsed.colors) parsed.colors = {};
      } catch {
        parsed = { colors: {} };
      }
    }
    const keys = Object.keys(parsed.colors);
    if (keys.length > 1500) {
      for (const key of keys.slice(0, 300)) delete parsed.colors[key];
    }
    parsed.colors[bookmarkId] = { pair, ts: Date.now() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore quota errors
  }
}
