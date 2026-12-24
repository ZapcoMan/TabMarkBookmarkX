<script setup lang="ts">
import { computed } from 'vue';
import IconSvg from '@/components/common/IconSvg.vue';
import { t } from '@/shared/i18n';
import { useSettingsStore } from '@/stores/settings';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const settingsStore = useSettingsStore();

const showLinksBar = computed(() => {
  const s = settingsStore.settings;
  return s.showHistoryLink !== false || s.showDownloadsLink !== false || s.showPasswordsLink !== false || s.showExtensionsLink !== false;
});

async function openSpecial(url: string): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      await chrome.tabs.create({ url });
    } else {
      window.open(url, '_blank');
    }
  } catch (error) {
    console.warn('[specialLinks] open failed:', error);
  }
}

function closeTip(): void {
  ui.settingsUpdateTipVisible = false;
  try {
    localStorage.setItem('settingsUpdateTipShown', 'true');
  } catch {
    // ignore
  }
}
</script>

<template>
  <div v-show="settingsStore.settings.showHistoryLink !== false || settingsStore.settings.showDownloadsLink !== false || settingsStore.settings.showPasswordsLink !== false || settingsStore.settings.showExtensionsLink !== false" class="links-icons" :class="{ hidden: !showLinksBar }">
    <a
      v-if="settingsStore.settings.showHistoryLink !== false"
      href="#history"
      id="history-link"
      :title="t('historyLinkTitle', '历史记录')"
      @click.prevent="openSpecial('chrome://history')"
    >
      <IconSvg name="history" />
    </a>
    <a
      v-if="settingsStore.settings.showDownloadsLink !== false"
      href="#downloads"
      id="downloads-link"
      :title="t('downloadsLinkTitle', '下载记录')"
      @click.prevent="openSpecial('chrome://downloads')"
    >
      <IconSvg name="download" />
    </a>
    <a
      v-if="settingsStore.settings.showPasswordsLink !== false"
      href="#passwords"
      id="passwords-link"
      :title="t('passwordsLinkTitle', '密码管理')"
      @click.prevent="openSpecial('chrome://password-manager/passwords')"
    >
      <IconSvg name="vpn_key" />
    </a>
    <a
      v-if="settingsStore.settings.showExtensionsLink !== false"
      href="#extensions"
      id="extensions-link"
      :title="t('extensionsLinkTitle', '扩展管理')"
      @click.prevent="openSpecial('chrome://extensions')"
    >
      <IconSvg name="extension" />
    </a>
  </div>
  <div class="settings-icon">
    <a href="#settings" id="settings-link" :title="t('settingsLinkTitle', '设置')" @click.prevent="ui.openSettings()">
      <IconSvg name="settings" />
    </a>
    <div class="settings-update-tip" :style="{ display: ui.settingsUpdateTipVisible ? 'block' : 'none' }">
      <div class="tip-content">
        <IconSvg name="info" />
        <div class="tip-text">
          <p>{{ t('settingsUpdateTip', '你可以在这里设置背景颜色、壁纸、悬浮球功能...') }}</p>
        </div>
        <button class="tip-close" type="button" @click="closeTip">
          <IconSvg name="close" />
        </button>
      </div>
      <div class="tip-arrow"></div>
    </div>
  </div>
</template>
