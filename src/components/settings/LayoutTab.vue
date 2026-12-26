<script setup lang="ts">
import { computed } from 'vue';
import SettingSwitch from '@/components/common/SettingSwitch.vue';
import { t } from '@/shared/i18n';
import { useSettingsStore } from '@/stores/settings';
import { MAX_WELCOME_MESSAGE_LENGTH, MAX_WELCOME_USER_NAME_LENGTH } from '@/utils/welcome';

defineProps<{ active: boolean }>();
const settingsStore = useSettingsStore();

const widthPreviewCount = computed(() => {
  const containerPx = Math.min(1200, Math.max(360, (typeof window !== 'undefined' ? window.innerWidth : 1440) - 320));
  const usable = (containerPx * settingsStore.settings.bookmarkContainerWidth) / 100;
  const perCard = settingsStore.settings.bookmarkWidth + 16;
  return Math.max(1, Math.floor(usable / perCard));
});

function setNumber(key: 'bookmarkWidth' | 'bookmarkCardHeight' | 'bookmarkContainerWidth' | 'searchBoxWidth', event: Event): void {
  const value = Number((event.target as HTMLInputElement).value);
  if (!Number.isFinite(value)) return;
  void settingsStore.update(key, value);
}

function setBool(
  key:
    | 'showWelcomeMessage'
    | 'enableCustomWelcomeMessage'
    | 'showFooter'
    | 'showHistoryLink'
    | 'showDownloadsLink'
    | 'showPasswordsLink'
    | 'showExtensionsLink',
  value: boolean,
): void {
  void settingsStore.update(key, value);
}

function setWelcomeMessage(event: Event): void {
  const value = (event.target as HTMLInputElement).value.slice(0, MAX_WELCOME_MESSAGE_LENGTH);
  void settingsStore.update('customWelcomeMessage', value);
}

function setWelcomeUserName(event: Event): void {
  const value = (event.target as HTMLInputElement).value.slice(0, MAX_WELCOME_USER_NAME_LENGTH);
  void settingsStore.update('welcomeUserName', value);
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

    <h4 class="settings-section-title">{{ t('searchBoxWidthTitle', '搜索框宽度设置') }}</h4>
    <div id="search-box-width-settings">
      <div class="slider-container" style="display: flex; align-items: center; gap: 10px">
        <input
          id="search-box-width-slider"
          type="range"
          min="320"
          max="800"
          step="10"
          :value="settingsStore.settings.searchBoxWidth"
          style="flex: 1"
          @input="setNumber('searchBoxWidth', $event)"
        />
        <div class="value-display" style="white-space: nowrap">
          <span id="search-box-width-value">{{ settingsStore.settings.searchBoxWidth }}</span>px
        </div>
      </div>
      <div class="preview-text" style="margin-top: 16px">
        <span>{{ t('searchBoxWidthDescription', '调整搜索框在页面中的宽度，窄屏下自动适应屏幕宽度') }}</span>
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
      <div id="welcome-message-settings" class="welcome-message-settings">
        <SettingSwitch
          id="enable-custom-welcome-message"
          :label="t('enableCustomWelcomeMessage', '自定义欢迎语')"
          :model-value="settingsStore.settings.enableCustomWelcomeMessage === true"
          @update:model-value="setBool('enableCustomWelcomeMessage', $event)"
        />
        <template v-if="settingsStore.settings.enableCustomWelcomeMessage === true">
          <label class="welcome-setting-label" for="custom-welcome-message">
            {{ t('customWelcomeMessageLabel', '欢迎语模板') }}
          </label>
          <input
            id="custom-welcome-message"
            type="text"
            class="welcome-setting-input"
            :maxlength="MAX_WELCOME_MESSAGE_LENGTH"
            :value="settingsStore.settings.customWelcomeMessage"
            placeholder="{greeting}, {name}!"
            @input="setWelcomeMessage"
          />
          <p class="welcome-setting-hint">
            {{ t('customWelcomeMessageHint', '使用 {greeting} 表示时段问候，{name} 表示用户名，例如：{greeting}，{name}！留空将使用默认欢迎语。') }}
          </p>
        </template>
        <template v-else>
          <label class="welcome-setting-label" for="welcome-user-name">
            {{ t('welcomeUserNameLabel', '自定义用户名') }}
          </label>
          <input
            id="welcome-user-name"
            type="text"
            class="welcome-setting-input"
            :maxlength="MAX_WELCOME_USER_NAME_LENGTH"
            :value="settingsStore.settings.welcomeUserName"
            :placeholder="t('welcomeUserNamePlaceholder', '留空使用默认用户名')"
            @input="setWelcomeUserName"
          />
          <p class="welcome-setting-hint">
            {{ t('welcomeUserNameHint', '仅替换默认欢迎语中的用户名，时段问候前缀保持不变。') }}
          </p>
        </template>
      </div>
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
