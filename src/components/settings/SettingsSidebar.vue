<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import AppearanceTab from '@/components/settings/AppearanceTab.vue';
import LayoutTab from '@/components/settings/LayoutTab.vue';
import SearchSettingsTab from '@/components/settings/SearchSettingsTab.vue';
import MiscTabs from '@/components/settings/MiscTabs.vue';
import { t } from '@/shared/i18n';
import { useThemeStore } from '@/stores/theme';
import { useUiStore } from '@/stores/ui';
import { useWallpaperStore } from '@/stores/wallpaper';

const ui = useUiStore();
const theme = useThemeStore();
const wallpaper = useWallpaperStore();

interface TabDef {
  key: string;
  labelKey: string;
  fallback: string;
}

const tabs: TabDef[] = [
  { key: 'appearance', labelKey: 'appearanceTab', fallback: '外观设置' },
  { key: 'layout', labelKey: 'layoutTab', fallback: '布局设置' },
  { key: 'search', labelKey: 'searchTab', fallback: '搜索设置' },
  { key: 'floating-ball', labelKey: 'floatingBallTab', fallback: '悬浮球设置' },
  { key: 'quick-links', labelKey: 'quickLinksTab', fallback: '网站推荐' },
  { key: 'link-opening', labelKey: 'linkOpeningTab', fallback: '链接打开方式' },
  { key: 'bookmark-management', labelKey: 'bookmarkManagementTab', fallback: '书签管理' },
  { key: 'wheel-switching', labelKey: 'wheelSwitchingTab', fallback: '滚轮切换' },
  { key: 'shortcuts', labelKey: 'shortcutsTab', fallback: '快捷键' },
  { key: 'donate', labelKey: 'donateTab', fallback: '支持我们' },
  { key: 'about', labelKey: 'aboutTab', fallback: '关于' },
];

const sidebarRef = ref<HTMLElement | null>(null);

function switchTab(key: string): void {
  ui.activeSettingsTab = key;
  if (key === 'appearance' && wallpaper.bingWallpapers.length === 0 && !wallpaper.bingLoading) {
    void wallpaper.fetchBingWallpapers();
  }
}

function close(): void {
  ui.closeSettings();
}

function onDocumentClick(event: MouseEvent): void {
  if (!ui.settingsOpen) return;
  const target = event.target as HTMLElement | null;
  if (!target) return;
  if (sidebarRef.value?.contains(target)) return;
  if (target.closest('.settings-icon')) return;
  if (target.closest('[data-keep-settings-open]')) return;
  ui.closeSettings();
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && ui.settingsOpen) ui.closeSettings();
}

watch(
  () => ui.settingsOpen,
  (open) => {
    if (open && wallpaper.bingWallpapers.length === 0 && !wallpaper.bingLoading) {
      void wallpaper.fetchBingWallpapers();
    }
  },
);

onMounted(() => {
  theme.apply();
  if (ui.settingsOpen) void wallpaper.fetchBingWallpapers();
  document.addEventListener('click', onDocumentClick);
  window.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick);
  window.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <div id="settings-sidebar" ref="sidebarRef" class="settings-sidebar" :class="{ open: ui.settingsOpen }">
    <div class="settings-sidebar-content">
      <div class="settings-sidebar-header">
        <h2 class="settings-modal-title">{{ t('settingsTitle', '设置') }}</h2>
        <span class="settings-sidebar-close" @click="close">&times;</span>
      </div>
      <div class="settings-layout">
        <div class="settings-sidebar-nav">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            class="settings-tab-button"
            :class="{ active: ui.activeSettingsTab === tab.key }"
            :data-tab="tab.key"
            @click="switchTab(tab.key)"
          >
            {{ t(tab.labelKey, tab.fallback) }}
          </button>
        </div>
        <div class="settings-content">
          <AppearanceTab :active="ui.activeSettingsTab === 'appearance'" />
          <LayoutTab :active="ui.activeSettingsTab === 'layout'" />
          <SearchSettingsTab :active="ui.activeSettingsTab === 'search'" />
          <MiscTabs :active-tab="ui.activeSettingsTab" />
        </div>
      </div>
    </div>
  </div>
  <div id="settings-overlay" class="settings-overlay"></div>
</template>
