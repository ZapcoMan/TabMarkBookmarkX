<script setup lang="ts">
import SettingSwitch from '@/components/common/SettingSwitch.vue';
import { t } from '@/shared/i18n';
import { useSettingsStore } from '@/stores/settings';

defineProps<{ active: boolean }>();
const settingsStore = useSettingsStore();

function setBool(
  key: 'showSearchBox' | 'showHistorySuggestions' | 'showBookmarkSuggestions' | 'openSearchInNewTab',
  value: boolean,
): void {
  void settingsStore.update(key, value);
}
</script>

<template>
  <div id="search-settings" class="settings-tab-content" :class="{ active }">
    <h3 class="settings-modal-subtitle">{{ t('searchSettingsTitle', '搜索设置') }}</h3>
    <p class="settings-description">{{ t('searchSettingsDescription', '自定义搜索建议的显示内容和行为') }}</p>

    <h4 class="settings-section-title">{{ t('searchBoxDisplayTitle', '搜索框显示') }}</h4>
    <SettingSwitch
      id="show-search-box"
      :label="t('showSearchBox', '显示搜索框')"
      :model-value="settingsStore.settings.showSearchBox === true"
      @update:model-value="setBool('showSearchBox', $event)"
    />

    <h4 class="settings-section-title">{{ t('searchSuggestionsTitle', '搜索建议设置') }}</h4>
    <div class="search-suggestions-settings">
      <SettingSwitch
        id="show-history-suggestions"
        :label="t('showHistorySuggestions', '显示历史记录建议')"
        :model-value="settingsStore.settings.showHistorySuggestions !== false"
        @update:model-value="setBool('showHistorySuggestions', $event)"
      />
      <SettingSwitch
        id="show-bookmark-suggestions"
        :label="t('showBookmarkSuggestions', '显示书签建议')"
        :model-value="settingsStore.settings.showBookmarkSuggestions !== false"
        @update:model-value="setBool('showBookmarkSuggestions', $event)"
      />
    </div>

    <h4 class="settings-section-title">{{ t('searchResultsOpeningTitle', '搜索结果打开方式') }}</h4>
    <div class="search-opening-settings">
      <SettingSwitch
        id="open-search-in-new-tab"
        :label="t('openSearchInNewTab', '在新标签页中打开搜索结果')"
        :model-value="settingsStore.settings.openSearchInNewTab !== false"
        @update:model-value="setBool('openSearchInNewTab', $event)"
      />
    </div>
  </div>
</template>
