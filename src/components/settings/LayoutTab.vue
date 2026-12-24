<script setup lang="ts">
import { computed } from 'vue';
import SettingSwitch from '@/components/common/SettingSwitch.vue';
import { t } from '@/shared/i18n';
import { useSettingsStore } from '@/stores/settings';

defineProps<{ active: boolean }>();
const settingsStore = useSettingsStore();

const widthPreviewCount = computed(() => {
  const containerPx = Math.min(1200, Math.max(360, (typeof window !== 'undefined' ? window.innerWidth : 1440) - 320));
  const usable = (containerPx * settingsStore.settings.bookmarkContainerWidth) / 100;
  const perCard = settingsStore.settings.bookmarkWidth + 16;
  return Math.max(1, Math.floor(usable / perCard));
});

function setNumber(key: 'bookmarkWidth' | 'bookmarkCardHeight' | 'bookmarkContainerWidth', event: Event): void {
  const value = Number((event.target as HTMLInputElement).value);
  if (!Number.isFinite(value)) return;
  void settingsStore.update(key, value);
}

function setBool(
  key:
    | 'showWelcomeMessage'
    | 'showFooter'
    | 'showHistoryLink'
    | 'showDownloadsLink'
    | 'showPasswordsLink'
    | 'showExtensionsLink',
  value: boolean,
): void {
  void settingsStore.update(key, value);
}
</script>

<template>
  <div id="layout-settings" class="settings-tab-content" :class="{ active }">
    <h3 class="settings-modal-subtitle">{{ t('layoutSettingsTitle', '布局设置') }}</h3>
    <p class="settings-description">{{ t('layoutSettingsDescription', '自定义界面元素的显示方式。') }}</p>

    <h4 class="settings-section-title">{{ t('bookmarkWidthTitle', '书签宽度设置') }}</h4>
    <div id="floating-width-settings">
      <div class="slider-container" style="display: flex; align-items: center; gap: 10px">
        <input
          id="width-slider"
          type="range"
          min="100"
          max="300"
          step="10"
          :value="settingsStore.settings.bookmarkWidth"
          style="flex: 1"
          @input="setNumber('bookmarkWidth', $event)"
        />
        <div class="value-display" style="white-space: nowrap">
          <span id="width-value">{{ settingsStore.settings.bookmarkWidth }}</span>px
        </div>
      </div>
      <div class="preview-text" style="margin-top: 16px">
        <span>{{ t('previewText', '每行书签按钮数量：') }}</span>
        <span id="width-preview-count">{{ widthPreviewCount }}</span>
      </div>
    </div>

    <h4 class="settings-section-title">{{ t('bookmarkHeightTitle', '书签卡片高度') }}</h4>
    <div id="card-height-settings">
      <div class="slider-container" style="display: flex; align-items: center; gap: 10px">
        <input
          id="height-slider"
          type="range"
          min="36"
          max="80"
          step="4"
          :value="settingsStore.settings.bookmarkCardHeight"
          style="flex: 1"
          @input="setNumber('bookmarkCardHeight', $event)"
        />
        <div class="value-display" style="white-space: nowrap">
          <span id="height-value">{{ settingsStore.settings.bookmarkCardHeight }}</span>px
        </div>
      </div>
      <div class="preview-text" style="margin-top: 16px">
        <span>{{ t('heightPreviewText', '调整书签卡片的高度') }}</span>
      </div>
    </div>

    <h4 class="settings-section-title">{{ t('containerWidthTitle', '书签容器宽度') }}</h4>
    <div id="container-width-settings">
      <div class="slider-container" style="display: flex; align-items: center; gap: 10px">
        <input
          id="container-width-slider"
          type="range"
          min="50"
          max="100"
          step="5"
          :value="settingsStore.settings.bookmarkContainerWidth"
          style="flex: 1"
          @input="setNumber('bookmarkContainerWidth', $event)"
        />
        <div class="value-display" style="white-space: nowrap">
          <span id="container-width-value">{{ settingsStore.settings.bookmarkContainerWidth }}</span>%
        </div>
      </div>
      <div class="preview-text" style="margin-top: 16px">
        <span>{{ t('containerWidthDescription', '调整书签容器在页面中的宽度比例') }}</span>
      </div>
    </div>

    <h4 class="settings-section-title">{{ t('interfaceElementsTitle', '界面元素显示') }}</h4>
    <div class="interface-elements-settings">
      <SettingSwitch
        id="show-welcome-message"
        :label="t('showWelcomeMessage', '显示欢迎语')"
        :model-value="settingsStore.settings.showWelcomeMessage"
        @update:model-value="setBool('showWelcomeMessage', $event)"
      />
      <SettingSwitch
        id="show-footer"
        :label="t('showFooter', '显示页脚')"
        :model-value="settingsStore.settings.showFooter"
        @update:model-value="setBool('showFooter', $event)"
      />
      <h4 class="settings-section-title">{{ t('quickAccessLinksTitle', '快捷访问链接') }}</h4>
      <SettingSwitch
        id="show-history-link"
        :label="t('showHistoryLink', '显示历史记录')"
        :model-value="settingsStore.settings.showHistoryLink"
        @update:model-value="setBool('showHistoryLink', $event)"
      />
      <SettingSwitch
        id="show-downloads-link"
        :label="t('showDownloadsLink', '显示下载记录')"
        :model-value="settingsStore.settings.showDownloadsLink"
        @update:model-value="setBool('showDownloadsLink', $event)"
      />
      <SettingSwitch
        id="show-passwords-link"
        :label="t('showPasswordsLink', '显示密码管理')"
        :model-value="settingsStore.settings.showPasswordsLink"
        @update:model-value="setBool('showPasswordsLink', $event)"
      />
      <SettingSwitch
        id="show-extensions-link"
        :label="t('showExtensionsLink', '显示扩展管理')"
        :model-value="settingsStore.settings.showExtensionsLink"
        @update:model-value="setBool('showExtensionsLink', $event)"
      />
    </div>
  </div>
</template>
