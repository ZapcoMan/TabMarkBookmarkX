import { SIDEPANEL_PATH, SYNC_DEFAULTS, STORAGE_KEYS } from '@/shared/constants';
import { sendTabMessage } from '@/shared/messaging';
import type { BookmarkNode, MessageRequest, SidePanelNavState } from '@/shared/types';
import { filterSafeUrls, isEmbeddableUrl, isSafeNavigationUrl } from '@/shared/url-safety';

const openingTabs = new Set<string>();
// 单次批量打开标签页上限，防止被诱导批量开标签
const MAX_OPEN_TABS = 50;
// 侧栏导航历史上限，防止存储无限增长
const MAX_NAV_HISTORY = 100;
const SIDEPANEL_ACTIVE_KEY = 'sidepanel_active';

// 仅接受来自本扩展页面（newtab/sidepanel/设置）的消息，排除任意网页上的 content script。
function isExtensionContext(sender: chrome.runtime.MessageSender): boolean {
  return (
    sender.id === chrome.runtime.id &&
    typeof sender.url === 'string' &&
    sender.url.startsWith(`chrome-extension://${chrome.runtime.id}/`)
  );
}

async function readSidePanelOpen(): Promise<boolean> {
  try {
    const stored = await chrome.storage.session.get(SIDEPANEL_ACTIVE_KEY);
    return stored[SIDEPANEL_ACTIVE_KEY] === true;
  } catch {
    return false;
  }
}

async function writeSidePanelOpen(isOpen: boolean): Promise<void> {
  try {
    await chrome.storage.session.set({ [SIDEPANEL_ACTIVE_KEY]: isOpen });
  } catch {
    // storage.session 不可用时忽略
  }
}

function toBookmarkNode(node: chrome.bookmarks.BookmarkTreeNode): BookmarkNode {
  return {
    id: node.id,
    parentId: node.parentId,
    index: node.index,
    url: node.url,
    title: node.title ?? '',
    dateAdded: node.dateAdded,
    dateGroupModified: node.dateGroupModified,
    children: node.children?.map(toBookmarkNode),
  };
}

function flattenBookmarks(nodes: chrome.bookmarks.BookmarkTreeNode[], out: BookmarkNode[] = []): BookmarkNode[] {
  for (const node of nodes) {
    if (node.url) {
      out.push(toBookmarkNode(node));
    }
    if (node.children?.length) flattenBookmarks(node.children, out);
  }
  return out;
}

async function readNavState(): Promise<SidePanelNavState> {
  try {
    const stored = await chrome.storage.local.get([
      STORAGE_KEYS.sidePanelHistory,
      STORAGE_KEYS.sidePanelCurrentIndex,
    ]);
    const history = Array.isArray(stored[STORAGE_KEYS.sidePanelHistory])
      ? (stored[STORAGE_KEYS.sidePanelHistory] as string[])
      : [];
    const currentIndex =
      typeof stored[STORAGE_KEYS.sidePanelCurrentIndex] === 'number'
        ? (stored[STORAGE_KEYS.sidePanelCurrentIndex] as number)
        : history.length - 1;
    return { history, currentIndex };
  } catch {
    return { history: [], currentIndex: -1 };
  }
}

async function writeNavState(state: SidePanelNavState): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEYS.sidePanelHistory]: state.history,
    [STORAGE_KEYS.sidePanelCurrentIndex]: state.currentIndex,
  });
}

function navDerived(state: SidePanelNavState): {
  canGoBack: boolean;
  canGoForward: boolean;
  url: string;
  historyLength: number;
  currentIndex: number;
} {
  const currentIndex = state.currentIndex;
  return {
    canGoBack: currentIndex > 0,
    canGoForward: currentIndex >= 0 && currentIndex < state.history.length - 1,
    url: state.history[currentIndex] ?? '',
    historyLength: state.history.length,
    currentIndex,
  };
}

async function pushHistory(url: string, truncate = true): Promise<SidePanelNavState> {
  const state = await readNavState();
  let history = state.history;
  let currentIndex = state.currentIndex;
  if (history.length === 0) {
    history = [SIDEPANEL_PATH];
    currentIndex = 0;
  }
  if (truncate && currentIndex < history.length - 1) {
    history = history.slice(0, currentIndex + 1);
  }
  if (history[currentIndex] !== url) {
    history = [...history.slice(0, currentIndex + 1), url];
    currentIndex += 1;
  }
  // 限制历史长度，丢弃最旧条目（保留 SIDEPANEL_PATH 起点）
  if (history.length > MAX_NAV_HISTORY) {
    const overflow = history.length - MAX_NAV_HISTORY;
    history = history.slice(overflow);
    currentIndex = Math.max(0, currentIndex - overflow);
  }
  const next = { history, currentIndex };
  await writeNavState(next);
  return next;
}

async function broadcastNavigationState(state: SidePanelNavState, tabId?: number): Promise<void> {
  const derived = navDerived(state);
  const message: MessageRequest = {
    action: 'updateNavigationState',
    ...derived,
  };
  try {
    if (typeof tabId === 'number') {
      await sendTabMessage(tabId, message);
      return;
    }
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    for (const tab of tabs) {
      if (typeof tab.id === 'number') await sendTabMessage(tab.id, message);
    }
  } catch {
    // active tab may not be scriptable
  }
}

async function toggleSidePanel(): Promise<void> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    const isOpen = await readSidePanelOpen();
    if (isOpen) {
      await chrome.sidePanel.setOptions({ enabled: false });
      await writeSidePanelOpen(false);
      return;
    }
    await chrome.sidePanel.setOptions({ tabId: tab.id, path: SIDEPANEL_PATH, enabled: true });
    await chrome.sidePanel.open({ tabId: tab.id });
    await writeSidePanelOpen(true);
    const tabId = tab.id;
    setTimeout(() => {
      void sendTabMessage(tabId, { action: 'sidepanelNavigation', isSidePanel: true });
    }, 1000);
  } catch (error) {
    console.warn('[background] toggleSidePanel failed:', error);
  }
}

async function handleOpenMultipleTabsAndGroup(request: MessageRequest): Promise<Record<string, unknown>> {
  const rawUrls = Array.isArray(request.urls) ? (request.urls as string[]) : [];
  const groupName = typeof request.groupName === 'string' ? request.groupName : 'TabMarkBookmarkX';
  const safeUrls = filterSafeUrls(rawUrls.filter((url) => typeof url === 'string')).slice(0, MAX_OPEN_TABS);
  const uniqueUrls = safeUrls.filter((url) => url.length > 0 && !openingTabs.has(url));
  if (uniqueUrls.length === 0) {
    return { success: false, error: 'No URLs to open' };
  }
  uniqueUrls.forEach((url) => openingTabs.add(url));
  try {
    const createdIds: number[] = [];
    for (const url of uniqueUrls) {
      const tab = await chrome.tabs.create({ url, active: false });
      if (typeof tab.id === 'number') createdIds.push(tab.id);
    }
    uniqueUrls.forEach((url) =>
      setTimeout(() => {
        openingTabs.delete(url);
      }, 1000),
    );
    if (createdIds.length > 1) {
      if (chrome.tabs.group && chrome.tabGroups) {
        try {
          const groupId = await chrome.tabs.group({ tabIds: createdIds as [number, ...number[]] });
          await chrome.tabGroups.update(groupId, { title: groupName, color: 'cyan' });
        } catch (error) {
          return {
            success: true,
            warning: error instanceof Error ? error.message : 'tabGroups API failed',
          };
        }
      } else {
        return { success: true, warning: 'tabGroups API 不可用，无法设置组名和颜色' };
      }
    }
    return { success: true };
  } catch (error) {
    uniqueUrls.forEach((url) => openingTabs.delete(url));
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

function normalizeSidePanelUrl(url: string): string {
  if (!url) return SIDEPANEL_PATH;
  if (!isEmbeddableUrl(url)) return url;
  if (url.includes('sidepanel.html') || url.includes('sidepanel_view=')) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}sidepanel_view=true`;
}

async function handleMessage(request: MessageRequest, sender: chrome.runtime.MessageSender): Promise<unknown> {
  switch (request.action) {
    case 'fetchBookmarks': {
      const tree = await chrome.bookmarks.getTree();
      return {
        bookmarks: tree.map(toBookmarkNode),
        processedBookmarks: flattenBookmarks(tree),
        success: true,
      };
    }
    case 'getDefaultBookmarkId': {
      const stored = await chrome.storage.local.get(STORAGE_KEYS.defaultBookmarkId);
      return { defaultBookmarkId: stored[STORAGE_KEYS.defaultBookmarkId] ?? null };
    }
    case 'setDefaultBookmarkId': {
      if (!isExtensionContext(sender)) return { success: false, error: 'Forbidden' };
      const defaultBookmarkId = typeof request.defaultBookmarkId === 'string' ? request.defaultBookmarkId : null;
      await chrome.storage.local.set({ [STORAGE_KEYS.defaultBookmarkId]: defaultBookmarkId });
      return { success: true };
    }
    case 'openMultipleTabsAndGroup':
      return handleOpenMultipleTabsAndGroup(request);
    case 'updateFloatingBallSetting': {
      if (!isExtensionContext(sender)) return { success: false, error: 'Forbidden' };
      const enabled = request.enabled !== false;
      await chrome.storage.sync.set({ enableFloatingBall: enabled });
      const tabs = await chrome.tabs.query({});
      await Promise.all(
        tabs
          .filter((tab): tab is chrome.tabs.Tab & { id: number } => typeof tab.id === 'number')
          .map((tab) => sendTabMessage(tab.id, { action: 'updateFloatingBall', enabled })),
      );
      return { success: true };
    }
    case 'openSidePanel': {
      await toggleSidePanel();
      return { success: true };
    }
    case 'navigateHome': {
      const state: SidePanelNavState = { history: [SIDEPANEL_PATH], currentIndex: 0 };
      await writeNavState(state);
      try {
        await chrome.sidePanel.setOptions({ path: SIDEPANEL_PATH, enabled: true });
      } catch {
        // ignore
      }
      await broadcastNavigationState(state, sender.tab?.id);
      const derived = navDerived(state);
      return { success: true, ...derived };
    }
    case 'navigateBack':
    case 'navigateForward': {
      const state = await readNavState();
      if (state.history.length === 0) {
        return { success: false, error: 'No history state found' };
      }
      const delta = request.action === 'navigateBack' ? -1 : 1;
      const nextIndex = state.currentIndex + delta;
      if (nextIndex < 0 || nextIndex >= state.history.length) {
        return {
          success: false,
          error: 'Cannot navigate in requested direction',
          ...navDerived(state),
        };
      }
      state.currentIndex = nextIndex;
      await writeNavState(state);
      const targetUrl = state.history[nextIndex] ?? SIDEPANEL_PATH;
      try {
        await chrome.sidePanel.setOptions({ path: SIDEPANEL_PATH, enabled: true });
      } catch {
        // ignore
      }
      await broadcastNavigationState(state, sender.tab?.id);
      return { success: true, ...navDerived(state), url: targetUrl };
    }
    case 'getNavigationState': {
      let state = await readNavState();
      if (state.history.length === 0) {
        state = { history: [SIDEPANEL_PATH], currentIndex: 0 };
        await writeNavState(state);
      }
      await broadcastNavigationState(state, sender.tab?.id);
      const derived = navDerived(state);
      return {
        success: true,
        ...derived,
        url: typeof request.url === 'string' && request.url ? request.url : derived.url,
      };
    }
    case 'updateSidePanelHistory': {
      const url = typeof request.url === 'string' ? request.url : SIDEPANEL_PATH;
      const state = await pushHistory(url);
      const derived = navDerived(state);
      const tabId = sender.tab?.id;
      if (typeof tabId === 'number') {
        await broadcastNavigationState(state, tabId);
      } else {
        await broadcastNavigationState(state);
      }
      return { success: true, ...derived };
    }
    case 'openUrlInSidePanel': {
      const rawUrl = typeof request.url === 'string' ? request.url : SIDEPANEL_PATH;
      if (!isSafeNavigationUrl(rawUrl)) return { success: false, error: 'Unsafe URL' };
      const url = isEmbeddableUrl(rawUrl) ? normalizeSidePanelUrl(rawUrl) : rawUrl;
      const state = request.updateHistory === false ? await readNavState() : await pushHistory(url);
      await chrome.storage.local.set({ sidePanelTargetUrl: url });
      try {
        await chrome.sidePanel.setOptions({ path: SIDEPANEL_PATH, enabled: true });
        if (typeof sender.tab?.id === 'number') {
          await chrome.sidePanel.open({ tabId: sender.tab.id });
        } else if (typeof sender.tab?.windowId === 'number') {
          await chrome.sidePanel.open({ windowId: sender.tab.windowId });
        }
      } catch {
        // sidePanel.open requires a user gesture on some Chrome versions
      }
      await broadcastNavigationState(state, sender.tab?.id);
      return { success: true };
    }
    case 'openInSidePanel': {
      const url = typeof request.url === 'string' ? request.url : '';
      if (!url) return { success: false, error: 'URL is required' };
      if (!isSafeNavigationUrl(url)) return { success: false, error: 'Unsafe URL' };
      if (openingTabs.has(url)) {
        return { success: false, error: 'URL is already being opened' };
      }
      openingTabs.add(url);
      try {
        const tab = await chrome.tabs.create({ url, active: true });
        setTimeout(() => openingTabs.delete(url), 1000);
        return { success: true, tabId: tab.id };
      } catch (error) {
        openingTabs.delete(url);
        return { success: false, error: error instanceof Error ? error.message : String(error) };
      }
    }
    case 'updateBookmarkDisplay': {
      if (!isExtensionContext(sender)) return { success: false, error: 'Forbidden' };
      const folderId = typeof request.folderId === 'string' ? request.folderId : '';
      const tabs = await chrome.tabs.query({});
      await Promise.all(
        tabs
          .filter((tab): tab is chrome.tabs.Tab & { id: number } => typeof tab.id === 'number')
          .map((tab) => sendTabMessage(tab.id, { action: 'updateBookmarkDisplay', folderId })),
      );
      return { success: true };
    }
    case 'getBookmarkFolder': {
      const folderId = typeof request.folderId === 'string' && request.folderId ? request.folderId : '1';
      try {
        const [node] = await chrome.bookmarks.get(folderId);
        if (!node) return { success: false, error: 'Folder not found' };
        const folder = toBookmarkNode(node);
        if (node.url) return { success: true, folder };
        try {
          const children = await chrome.bookmarks.getChildren(folderId);
          return { success: true, folder, children: children.map(toBookmarkNode) };
        } catch (error) {
          return { success: true, folder, error: error instanceof Error ? error.message : String(error) };
        }
      } catch (error) {
        return { success: false, error: error instanceof Error ? error.message : String(error) };
      }
    }
    case 'checkSidePanelStatus':
      return { isOpen: await readSidePanelOpen() };
    case 'reloadExtension':
      if (!isExtensionContext(sender)) return { success: false, error: 'Forbidden' };
      chrome.runtime.reload();
      return { success: true };
    case 'sidepanelNavigation':
      return { success: true };
    default:
      return { success: false, error: 'Unknown action' };
  }
}

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === chrome.runtime.OnInstalledReason.INSTALL) {
    try {
      await chrome.tabs.create({ url: 'chrome://newtab' });
    } catch {
      // ignore
    }
    await chrome.storage.local.set({ [STORAGE_KEYS.defaultBookmarkId]: null });
    await chrome.storage.sync.set({
      openInNewTab: SYNC_DEFAULTS.openInNewTab,
      sidepanelOpenInNewTab: SYNC_DEFAULTS.sidepanelOpenInNewTab,
      sidepanelOpenInSidepanel: SYNC_DEFAULTS.sidepanelOpenInSidepanel,
    });
  }
});

chrome.runtime.onMessage.addListener((request: MessageRequest, sender, sendResponse) => {
  if (!request || typeof request.action !== 'string') return false;
  handleMessage(request, sender)
    .then((response) => sendResponse(response))
    .catch((error: unknown) =>
      sendResponse({ success: false, error: error instanceof Error ? error.message : String(error) }),
    );
  return true;
});

chrome.commands?.onCommand.addListener((command) => {
  if (command === 'open_side_panel') void toggleSidePanel();
});

chrome.action?.onClicked.addListener(() => {
  void toggleSidePanel();
});
