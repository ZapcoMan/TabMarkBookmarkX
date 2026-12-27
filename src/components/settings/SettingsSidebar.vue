<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { t } from '@/shared/i18n';
import { useThemeStore } from '@/stores/theme';
import { useUiStore } from '@/stores/ui';
import { useWallpaperStore } from '@/stores/wallpaper';

// 按需异步加载 4 组设置面板：拆分主包体积，未访问过的 tab 不挂载
const AppearanceTab = defineAsyncComponent(() => import('@/components/settings/AppearanceTab.vue'));
const LayoutTab = defineAsyncComponent(() => import('@/components/settings/LayoutTab.vue'));
const SearchSettingsTab = defineAsyncComponent(() => import('@/components/settings/SearchSettingsTab.vue'));
const MiscTabs = defineAsyncComponent(() => import('@/components/settings/MiscTabs.vue'));

const MISC_TAB_KEYS = new Set([
  'floating-ball',
  'quick-links',
  'link-opening',
  'bookmark-management',
  'wheel-switching',
  'shortcuts',
  'about',
]);

const ui = useUiStore();
const theme = useThemeStore();
const wallpaper = useWallpaperStore();

// 已访问过的 tab 保持挂载（保留表单状态），其余不渲染
const visitedTabs = ref<Set<string>>(new Set());
const showMiscTabs = computed(() => [...visitedTabs.value].some((key) => MISC_TAB_KEYS.has(key)));

watch(
  () => [ui.settingsOpen, ui.activeSettingsTab] as const,
  ([open, tab]) => {
    if (!open || visitedTabs.value.has(tab)) return;
    const next = new Set(visitedTabs.value);
    next.add(tab);
    visitedTabs.value = next;
  },
  { immediate: true },
);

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
          <AppearanceTab v-if="visitedTabs.has('appearance')" :active="ui.activeSettingsTab === 'appearance'" />
          <LayoutTab v-if="visitedTabs.has('layout')" :active="ui.activeSettingsTab === 'layout'" />
          <SearchSettingsTab v-if="visitedTabs.has('search')" :active="ui.activeSettingsTab === 'search'" />
          <MiscTabs v-if="showMiscTabs" :active-tab="ui.activeSettingsTab" />
        </div>
      </div>
    </div>
  </div>
  <div id="settings-overlay" class="settings-overlay"></div>
</template>
