import { useSettingsStore } from '@/stores/settings';
import { useUiStore } from '@/stores/ui';
import { isInternalUrl } from '@/utils/bookmarks';
import { isEmbeddableUrl, isSafeNavigationUrl } from '@/shared/url-safety';

function appendSidePanelView(url: string): string {
  if (!isEmbeddableUrl(url) || url.includes('sidepanel_view=')) return url;
  return `${url}${url.includes('?') ? '&' : '?'}sidepanel_view=true`;
}

export function useOpenUrl() {
  const settingsStore = useSettingsStore();
  const ui = useUiStore();

  async function createTab(url: string, active = true): Promise<void> {
    if (!isSafeNavigationUrl(url)) return;
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      try {
        await chrome.tabs.create({ url, active });
        return;
      } catch {
        // fall through to window.open
      }
    }
    window.open(url, '_blank', 'noopener');
  }

  async function openNewWindow(url: string, incognito = false): Promise<void> {
    if (!isSafeNavigationUrl(url)) return;
    if (typeof chrome !== 'undefined' && chrome.windows?.create) {
      try {
        await chrome.windows.create({ url, incognito });
        return;
      } catch {
        // fall through
      }
    }
    window.open(url, '_blank', incognito ? 'noopener,noreferrer' : 'noopener');
  }

  async function openUrl(
    url: string,
    options: { forceNewTab?: boolean; allowSideFrame?: boolean } = {},
  ): Promise<void> {
    if (!url) return;
    if (!isSafeNavigationUrl(url)) return;
    if (isInternalUrl(url)) {
      await createTab(url);
      return;
    }
    const isSidePanelPage = window.location.pathname.includes('/sidepanel/');
    if (isSidePanelPage) {
      const sync = settingsStore.settings;
      if (
        sync.sidepanelOpenInSidepanel &&
        options.allowSideFrame !== false &&
        !options.forceNewTab &&
        isEmbeddableUrl(url)
      ) {
        ui.openSideFrame(appendSidePanelView(url));
        return;
      }
      if (sync.sidepanelOpenInNewTab || options.forceNewTab) {
        await createTab(url);
        return;
      }
      window.location.href = url;
      return;
    }
    if (options.forceNewTab || settingsStore.settings.openInNewTab) {
      await createTab(url);
    } else {
      window.location.href = url;
    }
  }

  return { openUrl, createTab, openNewWindow };
}
