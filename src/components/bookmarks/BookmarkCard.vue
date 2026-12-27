<script setup lang="ts">
import { computed, ref } from 'vue';
import { createFaviconUrl } from '@/shared/search-engines';
import { isSafeNavigationUrl } from '@/shared/url-safety';
import { useSettingsStore } from '@/stores/settings';
import { useThemeStore } from '@/stores/theme';
import { useOpenUrl } from '@/composables/useOpenUrl';
import type { BookmarkNode } from '@/shared/types';
import { extractColorsFromImage, getCachedColors, getCardGradientStyle, setCachedColors } from '@/utils/colors';
import type { ColorPair } from '@/utils/colors';

const props = defineProps<{ bookmark: BookmarkNode; index: number }>();
const settingsStore = useSettingsStore();
const theme = useThemeStore();
const { openUrl } = useOpenUrl();

const colors = ref<ColorPair | null>(getCachedColors(props.bookmark.id));
const iconFailed = ref(false);
let processingClick = false;

const faviconSrc = computed(() => {
  if (iconFailed.value || !props.bookmark.url) return '/images/placeholder-icon.svg';
  return createFaviconUrl(props.bookmark.url, 32);
});

// 仅安全协议才渲染为 href，阻断 javascript: 书签经中键/右键"在新标签页打开"绕过点击拦截
const safeHref = computed(() =>
  props.bookmark.url && isSafeNavigationUrl(props.bookmark.url) ? props.bookmark.url : undefined,
);

const cardStyle = computed<Record<string, string>>(() => {
  const style: Record<string, string> = {
    height: `${settingsStore.settings.bookmarkCardHeight}px`,
  };
  if (colors.value) Object.assign(style, getCardGradientStyle(colors.value, theme.isDark));
  return style;
});

function handleImageLoad(event: Event): void {
  const img = event.target as HTMLImageElement;
  const pair = extractColorsFromImage(img);
  colors.value = pair;
  setCachedColors(props.bookmark.id, pair);
}

function handleImageError(): void {
  iconFailed.value = true;
  const fallback: ColorPair = { primary: [200, 200, 200], secondary: [220, 220, 220] };
  colors.value = fallback;
}

function handleClick(event: MouseEvent): void {
  event.preventDefault();
  event.stopPropagation();
  if (processingClick) return;
  processingClick = true;
  window.setTimeout(() => {
    processingClick = false;
  }, 500);
  if (props.bookmark.url) void openUrl(props.bookmark.url);
}
</script>

<template>
  <a
    class="bookmark-card card"
    :href="safeHref"
    :data-id="bookmark.id"
    :data-parent-id="bookmark.parentId"
    :data-index="index"
    :style="cardStyle"
    :title="bookmark.title || bookmark.url"
    @click="handleClick"
  >
    <div class="favicon">
      <img class="w-6 h-6 mr-2" :src="faviconSrc" alt="" @load="handleImageLoad" @error="handleImageError" />
    </div>
    <div class="card-content">
      <div class="card-title">{{ bookmark.title || bookmark.url }}</div>
    </div>
  </a>
</template>
