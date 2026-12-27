<script setup lang="ts">
import { computed } from 'vue';
import IconSvg from '@/components/common/IconSvg.vue';
import { t } from '@/shared/i18n';
import { useBookmarksStore } from '@/stores/bookmarks';
import { useSettingsStore } from '@/stores/settings';
import { useThemeStore } from '@/stores/theme';
import type { BookmarkNode } from '@/shared/types';
import { getCardGradientStyle } from '@/utils/colors';

const props = defineProps<{ folder: BookmarkNode; index: number }>();
const bookmarks = useBookmarksStore();
const settingsStore = useSettingsStore();
const theme = useThemeStore();

const cardStyle = computed<Record<string, string>>(() => {
  const isDark = theme.isDark;
  const base = getCardGradientStyle(
    isDark
      ? { primary: [70, 70, 70], secondary: [88, 88, 88] }
      : { primary: [230, 230, 230], secondary: [240, 240, 240] },
    isDark,
  );
  return { height: `${settingsStore.settings.bookmarkCardHeight}px`, ...base };
});

function openFolder(): void {
  void bookmarks.openFolder(props.folder.id);
}
</script>

<template>
  <div
    class="bookmark-card card bookmark-folder"
    :data-id="folder.id"
    :data-parent-id="folder.parentId"
    :data-index="index"
    :style="cardStyle"
    :title="folder.title || t('unnamedFolder', '未命名文件夹')"
    @click="openFolder"
  >
    <span class="material-icons mr-2"><IconSvg name="folder" /></span>
    <div class="card-content">
      <div class="card-title">{{ folder.title || t('unnamedFolder', '未命名文件夹') }}</div>
    </div>
  </div>
</template>
