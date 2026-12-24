<script setup lang="ts">
import { computed } from 'vue';
import IconSvg from '@/components/common/IconSvg.vue';
import SettingSwitch from '@/components/common/SettingSwitch.vue';
import { CLEANUP_EXTENSION } from '@/shared/constants';
import { t } from '@/shared/i18n';
import { sendMessage } from '@/shared/messaging';
import { useQuickLinksStore } from '@/stores/quickLinks';
import { useSettingsStore } from '@/stores/settings';
import { useUiStore } from '@/stores/ui';

const props = defineProps<{ activeTab: string }>();
void props;

const settingsStore = useSettingsStore();
const quickLinks = useQuickLinksStore();
const ui = useUiStore();

const manifestVersion = (() => {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime?.getManifest) {
      return chrome.runtime.getManifest().version || '1.246';
    }
  } catch {
    // ignore
  }
  return '1.246';
})();

const versionLabel = computed(() => {
  try {
    if (typeof chrome !== 'undefined' && chrome.i18n?.getMessage) {
      const message = chrome.i18n.getMessage('version', [manifestVersion]);
      if (message) return message;
    }
  } catch {
    // ignore
  }
  return `v${manifestVersion}`;
});

async function onFloatingBallChange(enabled: boolean): Promise<void> {
  await settingsStore.update('enableFloatingBall', enabled);
  await sendMessage({ action: 'updateFloatingBallSetting', enabled });
}

async function onQuickLinksChange(enabled: boolean): Promise<void> {
  await settingsStore.update('enableQuickLinks', enabled);
  if (enabled) void quickLinks.refresh();
}

async function setOpenInNewTab(enabled: boolean): Promise<void> {
  await settingsStore.update('openInNewTab', enabled);
}

async function setSidepanelOpenInNewTab(enabled: boolean): Promise<void> {
  if (enabled && settingsStore.settings.sidepanelOpenInSidepanel) {
    await settingsStore.update('sidepanelOpenInSidepanel', false);
  }
  await settingsStore.update('sidepanelOpenInNewTab', enabled);
}

async function setSidepanelOpenInSidepanel(enabled: boolean): Promise<void> {
  if (enabled && settingsStore.settings.sidepanelOpenInNewTab) {
    await settingsStore.update('sidepanelOpenInNewTab', false);
  }
  await settingsStore.update('sidepanelOpenInSidepanel', enabled);
}

async function onWheelSwitchingChange(enabled: boolean): Promise<void> {
  await settingsStore.update('enableWheelSwitching', enabled);
  document.dispatchEvent(new CustomEvent('wheelSwitchingChanged', { detail: { enabled } }));
}

async function openBookmarkCleanup(): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.management?.get) {
      await chrome.management.get(CLEANUP_EXTENSION.ID);
      if (chrome.tabs?.create) {
        await chrome.tabs.create({ url: `chrome-extension://${CLEANUP_EXTENSION.ID}/index.html` });
      } else {
        window.open(`chrome-extension://${CLEANUP_EXTENSION.ID}/index.html`, '_blank');
      }
      return;
    }
  } catch {
    // extension not installed, prompt to install
  }
  ui.askConfirm(
    t('bookmarkCleanupSettingsTitle', '书签清理与统计'),
    t('bookmarkCleanupNotInstalled', '尚未安装书签清理工具，是否前往商店安装？'),
    () => {
      window.open(CLEANUP_EXTENSION.STORE_URL, '_blank', 'noopener');
    },
  );
}

async function openShortcutsPage(): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      await chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    } else {
      window.open('chrome://extensions/shortcuts', '_blank');
    }
  } catch (error) {
    console.warn('[settings] open shortcuts page failed:', error);
  }
}
</script>

<template>
  <div id="floating-ball-settings" class="settings-tab-content" :class="{ active: activeTab === 'floating-ball' }">
    <h3 class="settings-modal-subtitle">{{ t('floatingBallSettingsTitle', '悬浮球设置') }}</h3>
    <p>{{ t('floatingBallDescription', '开启悬浮球后会在页面右上角显示一个可点击的悬浮图标，用于快速访问搜索引擎和书签。') }}</p>
    <SettingSwitch
      id="enable-floating-ball"
      :label="t('enableFloatingBall', '启用悬浮球')"
      :model-value="settingsStore.settings.enableFloatingBall !== false"
      @update:model-value="onFloatingBallChange"
    />
  </div>

  <div id="quick-links-settings" class="settings-tab-content" :class="{ active: activeTab === 'quick-links' }">
    <h3 class="settings-modal-subtitle">{{ t('quickLinksSettings', '快捷链接设置') }}</h3>
    <p>{{ t('quickLinksDescription', '开启快捷链接后，将在搜索框下方显示您最常访问的网站，方便快速访问。访问新的网站时会自动更新快捷链接列表。') }}</p>
    <SettingSwitch
      id="enable-quick-links"
      :label="t('enableQuickLinks', '启用快捷链接')"
      :model-value="settingsStore.settings.enableQuickLinks !== false"
      @update:model-value="onQuickLinksChange"
    />
  </div>

  <div id="link-opening-settings" class="settings-tab-content" :class="{ active: activeTab === 'link-opening' }">
    <h3 class="settings-modal-subtitle">{{ t('linkOpeningSettingsTitle', '链接打开方式') }}</h3>
    <p>{{ t('linkOpeningDescription', '设置在主页面中点击书签和快捷链接时的打开方式。') }}</p>
    <SettingSwitch
      id="open-in-new-tab"
      :label="t('openInNewTab', '在新标签页中打开')"
      :model-value="settingsStore.settings.openInNewTab !== false"
      @update:model-value="setOpenInNewTab"
    />

    <h4 class="settings-section-title">{{ t('sidePanelLinkOpeningTitle', '侧边栏模式') }}</h4>
    <p>{{ t('sidePanelLinkOpeningDescription', '设置在侧边栏模式下点击书签时的打开方式。') }}</p>
    <SettingSwitch
      id="sidepanel-open-in-new-tab"
      :label="t('sidePanelOpenInNewTab', '在新标签页中打开')"
      :model-value="settingsStore.settings.sidepanelOpenInNewTab !== false"
      @update:model-value="setSidepanelOpenInNewTab"
    />
    <SettingSwitch
      id="sidepanel-open-in-sidepanel"
      :label="t('sidePanelOpenInSidepanel', '在侧边栏内打开')"
      :model-value="settingsStore.settings.sidepanelOpenInSidepanel === true"
      @update:model-value="setSidepanelOpenInSidepanel"
    />
  </div>

  <div id="bookmark-management-settings" class="settings-tab-content" :class="{ active: activeTab === 'bookmark-management' }">
    <h3 class="settings-modal-subtitle">{{ t('bookmarkCleanupSettingsTitle', '书签清理与统计') }}</h3>
    <p>{{ t('bookmarkCleanupSettingsDescription', '清理重复和失效的书签，查看书签使用统计数据，帮助您更好地管理书签。') }}</p>
    <div class="bookmark-cleanup-actions">
      <button id="open-bookmark-cleanup" type="button" class="primary-button" @click="openBookmarkCleanup">
        <IconSvg name="cleaning_services" />
        <span>{{ t('openBookmarkCleanup', '打开书签清理工具') }}</span>
      </button>
    </div>
  </div>

  <div id="wheel-switching-settings" class="settings-tab-content" :class="{ active: activeTab === 'wheel-switching' }">
    <h3 class="settings-modal-subtitle">{{ t('wheelSwitchingSettingsTitle', '滚轮切换设置') }}</h3>
    <p>{{ t('wheelSwitchingDescription', '配置默认文件夹的滚轮切换功能') }}</p>
    <SettingSwitch
      id="enable-wheel-switching"
      :label="t('enableWheelSwitching', '启用滚轮切换')"
      :model-value="settingsStore.settings.enableWheelSwitching === true"
      @update:model-value="onWheelSwitchingChange"
    />
  </div>

  <div id="shortcuts-settings" class="settings-tab-content" :class="{ active: activeTab === 'shortcuts' }">
    <h3 class="settings-modal-subtitle">{{ t('shortcutsSettingsTitle', '快捷键设置') }}</h3>
    <p class="settings-description">{{ t('shortcutsSettingsDescription', '自定义快捷键设置') }}</p>
    <div class="shortcuts-settings-container">
      <div id="configure-shortcuts" class="shortcut-item" @click="openShortcutsPage">
        <div class="shortcut-info">
          <span class="shortcut-name">{{ t('sidebarShortcutName', '侧边栏快捷键') }}</span>
          <div class="shortcut-value">
            <span class="shortcut-value-label">{{ t('shortcutValue', '默认') }}</span>
            <span class="shortcut-value-text">Alt/Command + B</span>
          </div>
        </div>
        <IconSvg name="chevron_right" />
      </div>
    </div>
  </div>

  <div id="donate-settings" class="settings-tab-content" :class="{ active: activeTab === 'donate' }">
    <h3 class="settings-modal-subtitle">{{ t('donateTitle', '支持 TabMark 开发') }}</h3>
    <p class="donate-description">
      {{ t('donateDescription', '如果您觉得 TabMark 有用，请考虑支持它的持续开发。您的贡献将帮助我们改进扩展并添加新功能。') }}
    </p>
    <div class="donate-options">
      <div class="donate-option">
        <h4 class="donate-option-title">{{ t('wechatDonateTitle', '微信支付') }}</h4>
        <div class="donate-qrcode-container">
          <img src="/images/wechat-donate.png" alt="WeChat Donate QR Code" class="donate-qrcode" />
          <p class="donate-qrcode-text">{{ t('scanQRCodeToDonate', '扫描二维码赞赏') }}</p>
        </div>
      </div>
    </div>
    <div class="donate-list-container">
      <a
        href="https://cooing-loganberry-b74.notion.site/Tabmark-1af1ee1c3b3a80d7b268fda1c74f0404"
        target="_blank"
        rel="noopener noreferrer"
        class="donate-list-button"
      >
        <span>{{ t('donateListLink', '查看赞赏列表') }}</span>
      </a>
    </div>
    <p class="donate-thank-you">{{ t('thankYouForSupport', '感谢您的支持！') }}</p>
  </div>

  <div id="about-settings" class="settings-tab-content" :class="{ active: activeTab === 'about' }">
    <h3 class="settings-modal-subtitle">{{ t('aboutTitle', '关于 TabMark') }}</h3>
    <div class="about-content">
      <img src="/images/logo.svg" alt="TabMark Logo" class="about-logo" />
      <p class="about-version">{{ versionLabel }}</p>
      <p class="about-description">
        {{ t('aboutDescription', 'TabMark 是一个简洁、高效的书签管理扩展，帮助您更好地组织和访问您的网络收藏。') }}
      </p>
      <div class="about-links">
        <a href="https://github.com/Alanrk/TabMark-Bookmark-New-Tab" target="_blank" rel="noopener noreferrer" class="about-link">
          <IconSvg name="code" />
          <span>{{ t('sourceCode', '源代码') }}</span>
        </a>
        <a href="https://x.com/thesowhale" class="about-link" target="_blank" rel="noopener noreferrer">
          <img src="/images/twitter-logo.png" alt="Twitter" class="twitter-icon" />
          <span>Twitter</span>
        </a>
        <a href="mailto:hello@ainewtab.app" class="about-link" target="_blank">
          <IconSvg name="feedback" />
          <span>{{ t('feedback', '邮箱') }}</span>
        </a>
        <a
          href="https://cooing-loganberry-b74.notion.site/Tabmark-59054bd6e444458986d1fc61a383e095"
          class="about-link"
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconSvg name="feedback" />
          <span>{{ t('feedbacks', '反馈建议') }}</span>
        </a>
        <p class="official-website">
          <a href="https://www.ainewtab.app" target="_blank" rel="noopener noreferrer">
            <span>{{ t('officialWebsite', '官方网站') }}</span>: https://www.ainewtab.app
          </a>
        </p>
      </div>
    </div>
  </div>
</template>
