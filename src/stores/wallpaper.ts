import { defineStore } from 'pinia';
import { ref } from 'vue';
import {
  BING_API_URL,
  DEFAULT_BACKGROUND_CLASS,
  GRADIENT_BACKGROUNDS,
  PRESET_WALLPAPERS,
} from '@/shared/constants';
import type { BingWallpaper } from '@/shared/types';
import { validateImageFile, compressImageFile } from '@/utils/image';

interface BingApiImage {
  url?: string;
  title?: string;
  copyright?: string;
  startdate?: string;
}

function readBoolean(key: string, fallback: boolean): boolean {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;
  return raw === 'true';
}

function readUserWallpapers(): string[] {
  try {
    const raw = localStorage.getItem('userWallpapers');
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

// 壁纸仅允许 http(s)、data:image 与扩展内相对路径；拒绝其它协议，防止 CSS 注入。
function isAllowedWallpaperUrl(value: string): boolean {
  if (typeof value !== 'string' || !value) return false;
  if (/[\r\n]/.test(value)) return false;
  return /^(https?:|data:image\/)/i.test(value) || value.startsWith('/');
}

// 构建 CSS url() 时转义反斜杠与双引号，防止逃逸出 url("...") 注入任意 CSS。
export function toCssUrl(value: string): string | null {
  if (!isAllowedWallpaperUrl(value)) return null;
  const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `url("${escaped}")`;
}

export const useWallpaperStore = defineStore('wallpaper', () => {
  const selectedBackground = ref<string>(
    localStorage.getItem('selectedBackground') || DEFAULT_BACKGROUND_CLASS,
  );
  const useDefaultBackground = ref<boolean>(readBoolean('useDefaultBackground', true));
  const originalWallpaper = ref<string>(localStorage.getItem('originalWallpaper') || '');
  const userWallpapers = ref<string[]>(readUserWallpapers());
  const presetWallpapers = ref(PRESET_WALLPAPERS);
  const bingWallpapers = ref<BingWallpaper[]>([]);
  const bingLoading = ref(false);
  const bingError = ref('');
  const initialized = ref(false);

  function apply(): void {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    const body = document.body;
    html.classList.remove('loading-wallpaper', ...GRADIENT_BACKGROUNDS);
    body.classList.remove('has-wallpaper');
    html.style.removeProperty('--wallpaper-image');
    body.style.removeProperty('--wallpaper-image');

    if (useDefaultBackground.value || !originalWallpaper.value) {
      const bgClass = GRADIENT_BACKGROUNDS.includes(
        selectedBackground.value as (typeof GRADIENT_BACKGROUNDS)[number],
      )
        ? selectedBackground.value
        : DEFAULT_BACKGROUND_CLASS;
      html.classList.add(bgClass);
      return;
    }
    const cssUrl = toCssUrl(originalWallpaper.value);
    if (!cssUrl) {
      // 非法壁纸 URL 回退到默认渐变背景
      html.classList.add(DEFAULT_BACKGROUND_CLASS);
      return;
    }
    html.style.setProperty('--wallpaper-image', cssUrl);
    body.style.setProperty('--wallpaper-image', cssUrl);
    body.classList.add('has-wallpaper');
  }

  function persistState(): void {
    try {
      localStorage.setItem('selectedBackground', selectedBackground.value);
      localStorage.setItem('useDefaultBackground', String(useDefaultBackground.value));
      if (originalWallpaper.value) {
        localStorage.setItem('originalWallpaper', originalWallpaper.value);
      } else {
        localStorage.removeItem('originalWallpaper');
      }
    } catch (error) {
      console.warn('[wallpaper] persist failed:', error);
    }
  }

  function applyAndPersist(): void {
    persistState();
    apply();
  }

  function setGradient(className: string): void {
    selectedBackground.value = className;
    useDefaultBackground.value = true;
    originalWallpaper.value = '';
    applyAndPersist();
  }

  function setWallpaper(url: string): void {
    if (!isAllowedWallpaperUrl(url)) return;
    originalWallpaper.value = url;
    useDefaultBackground.value = false;
    selectedBackground.value = DEFAULT_BACKGROUND_CLASS;
    applyAndPersist();
  }

  function reset(): void {
    selectedBackground.value = DEFAULT_BACKGROUND_CLASS;
    useDefaultBackground.value = true;
    originalWallpaper.value = '';
    applyAndPersist();
  }

  async function uploadWallpaper(file: File): Promise<string | null> {
    const validation = validateImageFile(file);
    if (validation) return validation;
    try {
      const dataUrl = await compressImageFile(file);
      userWallpapers.value = [dataUrl];
      try {
        localStorage.setItem('userWallpapers', JSON.stringify(userWallpapers.value));
      } catch {
        // ignore quota issues
      }
      setWallpaper(dataUrl);
      return null;
    } catch (error) {
      console.warn('[wallpaper] upload failed:', error);
      return 'uploadFailed';
    }
  }

  async function fetchBingWallpapers(): Promise<void> {
    if (bingLoading.value) return;
    bingLoading.value = true;
    bingError.value = '';
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(BING_API_URL, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as { images?: BingApiImage[] };
      bingWallpapers.value = (data.images ?? [])
        .filter((item) => !!item.url)
        .map((item) => ({
          url: item.url?.startsWith('http') ? item.url : `https://cn.bing.com${item.url ?? ''}`,
          title: item.title ?? item.copyright ?? 'Bing Wallpaper',
          copyright: item.copyright,
          date: item.startdate,
        }))
        .filter((item) => /^https?:/i.test(item.url));
    } catch (error) {
      bingError.value = error instanceof Error ? error.message : 'loadFailed';
    } finally {
      window.clearTimeout(timeout);
      bingLoading.value = false;
    }
  }

  function init(): void {
    if (initialized.value) {
      apply();
      return;
    }
    initialized.value = true;
    selectedBackground.value = localStorage.getItem('selectedBackground') || DEFAULT_BACKGROUND_CLASS;
    useDefaultBackground.value = readBoolean('useDefaultBackground', true);
    originalWallpaper.value = localStorage.getItem('originalWallpaper') || '';
    userWallpapers.value = readUserWallpapers();
    if (!localStorage.getItem('selectedBackground') && !localStorage.getItem('originalWallpaper')) {
      persistState();
    }
    apply();
  }

  return {
    selectedBackground,
    useDefaultBackground,
    originalWallpaper,
    userWallpapers,
    presetWallpapers,
    bingWallpapers,
    bingLoading,
    bingError,
    init,
    apply,
    setGradient,
    setWallpaper,
    reset,
    uploadWallpaper,
    fetchBingWallpapers,
  };
});
