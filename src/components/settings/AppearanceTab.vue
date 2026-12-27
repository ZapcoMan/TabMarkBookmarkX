<script setup lang="ts">
import { computed } from 'vue';
import IconSvg from '@/components/common/IconSvg.vue';
import { GRADIENT_BACKGROUNDS } from '@/shared/constants';
import { t } from '@/shared/i18n';
import type { ThemeMode } from '@/shared/types';
import { useThemeStore } from '@/stores/theme';
import { useUiStore } from '@/stores/ui';
import { useWallpaperStore, toCssUrl } from '@/stores/wallpaper';

defineProps<{ active: boolean }>();

const theme = useThemeStore();
const wallpaper = useWallpaperStore();
const ui = useUiStore();

const gradientOptions = computed(() => GRADIENT_BACKGROUNDS.map((bg) => ({ bg, active: wallpaper.useDefaultBackground && wallpaper.selectedBackground === bg })));

// 缩略图背景同样走协议白名单 + 转义，避免 url('...') 插值注入
function bgImage(url: string): Record<string, string> {
  return { backgroundImage: toCssUrl(url) ?? 'none' };
}

function onThemeChange(event: Event): void {
  theme.setMode((event.target as HTMLSelectElement).value as ThemeMode);
}

const UPLOAD_ERROR_FALLBACKS: Record<string, string> = {
  pleaseUploadImage: '请上传图片文件',
  imageSizeExceeded: '图片大小不能超过 10MB',
  uploadFailed: '壁纸上传失败，请重试',
};

async function onUpload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const errorKey = await wallpaper.uploadWallpaper(file);
  input.value = '';
  if (errorKey) {
    ui.showToast(t(errorKey, UPLOAD_ERROR_FALLBACKS[errorKey] ?? '壁纸上传失败，请重试'));
  } else {
    ui.showToast(t('wallpaperUploaded', '壁纸已更新'));
  }
}

function resetWallpaper(): void {
  wallpaper.reset();
  ui.showToast(t('wallpaperResetSuccess', '已恢复默认背景'));
}
</script>

<template>
  <div id="appearance-settings" class="settings-tab-content" :class="{ active }">
    <h4 class="settings-section-title">{{ t('themeTitle', '主题设置') }}</h4>
    <div class="theme-setting-section">
      <select id="theme-select" class="theme-select" :value="theme.mode" @change="onThemeChange">
        <option value="light">{{ t('lightTheme', '浅色') }}</option>
        <option value="dark">{{ t('darkTheme', '深色') }}</option>
        <option value="auto">{{ t('autoTheme', '跟随系统') }}</option>
      </select>
    </div>

    <h4 class="settings-section-title">{{ t('solidBackgroundTitle', '纯色背景') }}</h4>
    <div class="settings-background-options">
      <div
        v-for="option in gradientOptions"
        :key="option.bg"
        class="settings-bg-option"
        :class="[option.bg, { active: option.active }]"
        :data-bg="option.bg"
        :title="option.bg"
        @click="wallpaper.setGradient(option.bg)"
      ></div>
    </div>

    <div class="wallpaper-section">
      <h4 class="settings-section-title">{{ t('bingWallpapersTitle', '必应壁纸') }}</h4>
      <div class="bing-wallpapers-section">
        <div class="bing-wallpapers-grid">
          <div
            v-for="item in wallpaper.bingWallpapers"
            :key="item.url"
            class="bing-wallpaper-item"
            :class="{ active: wallpaper.originalWallpaper === item.url }"
            :data-wallpaper-url="item.url"
            @click="wallpaper.setWallpaper(item.url)"
          >
            <div class="bing-wallpaper-thumbnail" :style="bgImage(item.url)"></div>
            <div class="bing-wallpaper-info">
              <div class="bing-wallpaper-title">{{ item.title }}</div>
              <div class="bing-wallpaper-date">{{ item.date }}</div>
            </div>
          </div>
          <div v-if="wallpaper.bingLoading" class="bing-wallpaper-item" style="display: flex; align-items: center; justify-content: center; color: #94a3b8; font-size: 12px">
            {{ t('loading', '加载中...') }}
          </div>
          <div v-if="!wallpaper.bingLoading && wallpaper.bingWallpapers.length === 0" style="grid-column: 1 / -1; color: #94a3b8; font-size: 12px; text-align: center; padding: 12px">
            {{ t('bingWallpapersLoadFailed', '必应壁纸加载失败') }}
          </div>
        </div>
      </div>

      <h4 class="settings-section-title">{{ t('presetWallpaperTitle', '预设壁纸') }}</h4>
      <div class="wallpaper-options">
        <div
          v-for="preset in wallpaper.presetWallpapers"
          :key="preset.url"
          class="wallpaper-option"
          :class="{ active: wallpaper.originalWallpaper === preset.url }"
          :data-wallpaper-url="preset.url"
          :title="preset.title"
          :style="bgImage(preset.url)"
          @click="wallpaper.setWallpaper(preset.url)"
        ></div>
        <div
          v-for="(userWallpaper, index) in wallpaper.userWallpapers"
          :key="`user-${index}`"
          class="wallpaper-option"
          :class="{ active: wallpaper.originalWallpaper === userWallpaper }"
          :title="t('userWallpaper', '我的壁纸')"
          :style="bgImage(userWallpaper)"
          @click="wallpaper.setWallpaper(userWallpaper)"
        ></div>
      </div>

      <div class="wallpaper-actions">
        <button id="reset-wallpaper" class="reset-button" type="button" @click="resetWallpaper">
          <IconSvg name="refresh" />
          <span>{{ t('resetWallpaper', '恢复默认背景') }}</span>
        </button>
        <label for="upload-wallpaper" class="upload-wallpaper-label">
          <IconSvg name="upload" />
          <span>{{ t('uploadWallpaper', '上传壁纸') }}</span>
        </label>
        <input id="upload-wallpaper" type="file" accept="image/*" @change="onUpload" />
      </div>
    </div>
  </div>
</template>
