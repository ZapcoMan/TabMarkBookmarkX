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

const settingsStore = useSettingsStore();
const quickLinks = useQuickLinksStore();
const ui = useUiStore();

const manifestVersion = (() => {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime?.getManifest) {
      return chrome.runtime.getManifest().version || '1.249';
    }
  } catch {
    // ignore
  }
  return '1.249';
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
}

async function openInstalledCleanup(): Promise<boolean> {
  try {
    if (typeof chrome !== 'undefined' && chrome.management?.get) {
      await chrome.management.get(CLEANUP_EXTENSION.ID);
      const url = `chrome-extension://${CLEANUP_EXTENSION.ID}/index.html`;
      if (chrome.tabs?.create) {
        await chrome.tabs.create({ url });
      } else {
        window.open(url, '_blank');
      }
      return true;
    }
  } catch {
    // extension not installed
  }
  return false;
}

async function openBookmarkCleanup(): Promise<void> {
  // management 为可选权限：点击时按需申请，避免安装期"管理应用和扩展"警告。
  // 必须在用户手势内（首个 await 之前）调用 permissions.request。
  try {
    if (typeof chrome !== 'undefined' && chrome.permissions?.request) {
      const granted = await chrome.permissions.request({ permissions: ['management'] });
      if (granted && (await openInstalledCleanup())) return;
    } else if (await openInstalledCleanup()) {
      return;
    }
  } catch {
    // fall through to store prompt
  }
  ui.askConfirm(
    t('bookmarkCleanupSettingsTitle', '书签清理与统计'),
    t('bookmarkCleanupNotInstalled', '尚未安装书签清理工具，是否前往商店安装？'),
    () => {
      window.open(CLEANUP_EXTENSION.STORE_URL, '_blank', 'noopener');
    },
    t('goToStoreInstall', '前往安装'),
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

  <div id="about-settings" class="settings-tab-content" :class="{ active: activeTab === 'about' }">
    <h3 class="settings-modal-subtitle">{{ t('aboutTitle', '关于 TabMarkBookmarkX') }}</h3>
    <div class="about-content">
      <img src="/images/logo.svg" alt="TabMarkBookmarkX Logo" class="about-logo" />
      <p class="about-version">{{ versionLabel }}</p>
      <p class="about-description">
        {{ t('aboutDescription', 'TabMarkBookmarkX 是一个简洁、高效的书签管理扩展，帮助您更好地组织和访问您的网络收藏。') }}
      </p>
      <div class="about-links">
        <a href="https://github.com/ZapcoMan/TabMarkBookmarkX" target="_blank" rel="noopener noreferrer" class="about-link">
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
          <a href="https://zapcoman.github.io/TabMarkBookmarkX/" target="_blank" rel="noopener noreferrer">
            <span>{{ t('officialWebsite', '官方网站') }}</span>: https://zapcoman.github.io/TabMarkBookmarkX/
          </a>
        </p>
      </div>
    </div>
  </div>
</template>
