import { reactive } from 'vue';
import { t } from '@/shared/i18n';
import { useUiStore } from '@/stores/ui';

interface FeatureEntry {
  version: string;
  key: string;
  messageKey: string;
}

const FEATURES: FeatureEntry[] = [
  { version: '1.238', key: 'bookmarkCleanup', messageKey: 'bookmarkCleanupFeature' },
  { version: '1.239', key: 'sidebarFeatures', messageKey: 'sidebarFeaturesFeature' },
  { version: '1.241', key: 'searchEngineUpdate', messageKey: 'searchEngineUpdateFeature' },
  { version: '1.243', key: 'customTab', messageKey: 'customTabFeature' },
  { version: '1.244', key: 'shortcuts', messageKey: 'shortcutsFeature' },
  { version: '1.245', key: 'searchSuggestions', messageKey: 'searchSuggestionsFeature' },
];

function compareVersion(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function useFeatureTips() {
  const ui = useUiStore();
  const state = reactive({
    visible: false,
    message: '',
    key: '',
    settingsTipVisible: false,
  });

  let queue: FeatureEntry[] = [];
  let initialized = false;
  let lastVersion = '0.0.0';

  function showNext(): void {
    const next = queue.shift();
    if (!next) {
      state.visible = false;
      try {
        localStorage.setItem('lastVersion', lastVersion);
      } catch {
        // ignore
      }
      return;
    }
    state.key = next.key;
    state.message = t(next.messageKey, t('newFeatureTitle', '新功能'));
    state.visible = true;
  }

  function closeCurrent(): void {
    if (!state.key) return;
    try {
      localStorage.setItem(`hasShown${state.key}Tips`, 'true');
    } catch {
      // ignore
    }
    state.key = '';
    window.setTimeout(showNext, 300);
  }

  function init(): void {
    if (initialized) return;
    initialized = true;
    lastVersion = '0.0.0';
    try {
      lastVersion = localStorage.getItem('lastVersion') || '0.0.0';
    } catch {
      lastVersion = '0.0.0';
    }
    let currentVersion = '1.249';
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime?.getManifest) {
        currentVersion = chrome.runtime.getManifest().version || currentVersion;
      }
    } catch {
      currentVersion = '1.249';
    }
    if (compareVersion(currentVersion, lastVersion) > 0) {
      queue = FEATURES.filter((item) => {
        if (compareVersion(item.version, lastVersion) <= 0) return false;
        if (compareVersion(item.version, currentVersion) > 0) return false;
        try {
          return localStorage.getItem(`hasShown${item.key}Tips`) !== 'true';
        } catch {
          return true;
        }
      });
      lastVersion = currentVersion;
      if (queue.length > 0) {
        window.setTimeout(showNext, 1200);
      } else {
        try {
          localStorage.setItem('lastVersion', currentVersion);
        } catch {
          // ignore
        }
      }
    }
    window.setTimeout(() => {
      try {
        if (localStorage.getItem('settingsUpdateTipShown') !== 'true') {
          state.settingsTipVisible = true;
          ui.settingsUpdateTipVisible = true;
        }
      } catch {
        // ignore
      }
    }, 2500);
  }

  function closeSettingsTip(): void {
    state.settingsTipVisible = false;
    ui.settingsUpdateTipVisible = false;
    try {
      localStorage.setItem('settingsUpdateTipShown', 'true');
    } catch {
      // ignore
    }
  }

  return { state, init, closeCurrent, closeSettingsTip };
}
