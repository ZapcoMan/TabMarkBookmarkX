import { t } from '@/shared/i18n';
import { sendMessage } from '@/shared/messaging';
import { getSync, getLocal, setLocal } from '@/shared/storage';
import type { BookmarkNode, MessageRequest } from '@/shared/types';
import { getSearchUrl, loadCustomEngines, ALL_ENGINES } from '@/shared/search-engines';
import { filterSafeUrls, isSafeNavigationUrl } from '@/shared/url-safety';

interface FloatingSearchItem {
  name: string;
  label: string;
  url: string;
  icon: string;
  shortcut: string;
}

const FLOATING_ENGINES: FloatingSearchItem[] = [
  { name: 'google', label: 'Google', url: 'https://www.google.com/search?q=', icon: 'images/google-logo.svg', shortcut: '1' },
  { name: 'bing', label: 'Bing', url: 'https://www.bing.com/search?q=', icon: 'images/bing-logo.png', shortcut: '2' },
  { name: 'baidu', label: '百度', url: 'https://www.baidu.com/s?wd=', icon: 'images/baidu-logo.svg', shortcut: '3' },
  { name: 'kimi', label: 'Kimi', url: 'https://kimi.moonshot.cn/?q=', icon: 'images/kimi-logo.svg', shortcut: '4' },
  { name: 'felo', label: 'Felo', url: 'https://felo.ai/search?q=', icon: 'images/felo-logo.svg', shortcut: '5' },
  { name: 'metaso', label: '秘塔', url: 'https://metaso.cn/?q=', icon: 'images/sider-icon/metaso-logo.png', shortcut: '6' },
  { name: 'doubao', label: '豆包', url: 'https://www.doubao.com/chat/?q=', icon: 'images/sider-icon/doubao-logo.png', shortcut: '7' },
  { name: 'chatgpt', label: 'ChatGPT', url: 'https://chatgpt.com/?q=', icon: 'images/sider-icon/chatgpt-logo.svg', shortcut: '8' },
  { name: 'grok', label: 'Grok', url: 'https://grok.com/?q=', icon: 'images/grok-logo.svg', shortcut: '9' },
];

function iconUrl(path: string): string {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) return chrome.runtime.getURL(path);
  } catch {
    // ignore
  }
  return `/${path}`;
}

function faviconFor(url: string): string {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
      const base = chrome.runtime.getURL('/_favicon/');
      return `${base}?pageUrl=${encodeURIComponent(url)}&size=32`;
    }
  } catch {
    // ignore
  }
  return iconUrl('images/placeholder-icon.svg');
}

function getSearchQuery(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get('q') || params.get('p') || params.get('text') || params.get('wd') || '';
}

const SITE_INPUT_CONFIGS = [
  { host: 'kimi.moonshot.cn', input: '[role="textbox"]' },
  { host: 'chatgpt.com', input: 'textarea[data-id="root"]' },
  { host: 'www.doubao.com', input: 'textarea[data-testid="chat_input_input"]' },
  { host: 'chat.deepseek.com', input: 'textarea#chat-input' },
  { host: 'grok.com', input: 'textarea.grok-chat-input' },
];

function hostMatches(hostname: string, host: string): boolean {
  return hostname === host || hostname.endsWith(`.${host}`);
}

function autoFillAiSite(): void {
  const query = getSearchQuery();
  if (!query) return;
  // 精确/子域匹配，避免 kimi.moonshot.cn.evil.com 一类子串绕过
  const config = SITE_INPUT_CONFIGS.find((item) => hostMatches(window.location.hostname, item.host));
  if (!config) return;
  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts += 1;
    const input = document.querySelector<HTMLTextAreaElement | HTMLElement>(config.input);
    if (!input) {
      if (attempts > 10) window.clearInterval(timer);
      return;
    }
    if (input instanceof HTMLTextAreaElement) {
      input.value = query;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      input.textContent = query;
      input.dispatchEvent(new InputEvent('input', { bubbles: true, data: query }));
    }
    // 仅填充输入框，不自动点击发送，避免 URL 中的 q 参数被直接提交（提示注入面）
    window.clearInterval(timer);
  }, 1000);
}

function initContentScript(): void {
  if (document.getElementById('tabmarkbookmarkx-extension-root')) return;

  const extensionContainer = document.createElement('div');
  extensionContainer.id = 'tabmarkbookmarkx-extension-root';
  extensionContainer.style.setProperty('all', 'initial');
  document.documentElement.appendChild(extensionContainer);
  const shadow = extensionContainer.attachShadow({ mode: 'closed' });

  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    #floating-button {
      position: fixed; top: 20%; right: 0; width: 40px; height: 40px;
      border-radius: 20px 0 0 20px; z-index: 2147483647; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      background: rgba(255,255,255,.92); box-shadow: 0 2px 10px rgba(0,0,0,.18);
      transition: width .2s ease, background .2s ease;
    }
    #floating-button:hover { width: 56px; background: #e2e8f0; }
    #floating-button img.floating-button-icon { width: 24px; height: 24px; margin-left: 4px; pointer-events: none; }
    .floating-tooltip {
      position: absolute; right: 50px; top: 50%; transform: translateY(-50%);
      width: 300px; border-radius: 8px; padding: 16px; background: #fff;
      box-shadow: 0 4px 18px rgba(0,0,0,.2); opacity: 0; visibility: hidden;
      transition: opacity .2s ease; cursor: default;
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    }
    #floating-button:hover .floating-tooltip { opacity: 1; visibility: visible; }
    .floating-tooltip.hidden { display: none !important; }
    .tooltip-row { display: grid; grid-template-columns: 92px 1fr; gap: 16px; margin-bottom: 10px; }
    .tooltip-action { font-size: 13px; font-weight: 600; color: #1a202c; }
    .tooltip-desc { font-size: 12px; color: #64748b; line-height: 1.4; }
    .tooltip-close {
      position: absolute; top: 6px; right: 6px; width: 24px; height: 24px;
      border: none; border-radius: 50%; background: transparent; cursor: pointer;
      display: flex; align-items: center; justify-content: center; color: #94a3b8; font-size: 16px;
    }
    .tooltip-close:hover { background: #f1f5f9; color: #334155; }
    #sidebar-container {
      position: fixed; top: 0; right: 0; width: 280px; height: 100vh;
      background: #fff; box-shadow: -2px 0 5px rgba(0,0,0,.1);
      transition: transform .3s; transform: translateX(0); z-index: 2147483646; padding: 8px;
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    }
    #sidebar-container.collapsed { transform: translateX(100%); }
    #search-switcher { height: 100%; display: flex; flex-direction: column; overflow: auto; padding: 20px 0 0; }
    #search-switcher ul { list-style: none; margin: 0; padding: 0; }
    #search-switcher li {
      display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600;
      color: #1a202c; padding: 8px 16px; margin: 4px 8px; border-radius: 8px; cursor: pointer; position: relative;
    }
    #search-switcher li:hover, #search-switcher li.selected { background: #e2e8f0; color: #4285f4; }
    #search-switcher li img { width: 18px; height: 18px; object-fit: contain; }
    .shortcut-key { position: absolute; left: 72%; color: #717882; font-size: 12px; }
    #bookmark-list { padding: 16px 0 60px !important; list-style: none; margin: 0; overflow: auto; }
    .bookmark-item { margin: 2px 8px; }
    .bookmark-link { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 6px; text-decoration: none; color: #1a202c; }
    .bookmark-link:hover { background: #f1f5f9; }
    .bookmark-icon { width: 16px; height: 16px; flex-shrink: 0; }
    .bookmark-title { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `;
  shadow.appendChild(style);

  const tooltip = document.createElement('div');
  tooltip.className = 'floating-tooltip';
  // 用 textContent 构建，避免 innerHTML 插值 i18n 文案的注入隐患
  const tooltipRows: Array<[string, string]> = [
    [t('floatingBallClickTip', '点击悬浮球'), t('floatingBallClickDesc', '展开快捷搜索和书签列表')],
    [t('floatingBallAltClickTip', 'Alt + 点击'), t('floatingBallAltClickDesc', '打开浏览器侧边栏')],
    [t('floatingBallShortcutTip', '快捷键'), t('floatingBallShortcutDesc', 'Alt/Cmd + B')],
  ];
  for (const [action, desc] of tooltipRows) {
    const row = document.createElement('div');
    row.className = 'tooltip-row';
    const actionEl = document.createElement('div');
    actionEl.className = 'tooltip-action';
    actionEl.textContent = action;
    const descEl = document.createElement('div');
    descEl.className = 'tooltip-desc';
    descEl.textContent = desc;
    row.append(actionEl, descEl);
    tooltip.appendChild(row);
  }
  const tooltipClose = document.createElement('button');
  tooltipClose.type = 'button';
  tooltipClose.className = 'tooltip-close';
  tooltipClose.title = t('doNotShowAgain', '不再提示');
  tooltipClose.textContent = '\u2715';
  tooltip.appendChild(tooltipClose);

  const floatingButton = document.createElement('div');
  floatingButton.id = 'floating-button';
  const buttonIcon = document.createElement('img');
  buttonIcon.className = 'floating-button-icon';
  buttonIcon.alt = 'TabMarkBookmarkX';
  buttonIcon.src = iconUrl('images/icon-48.png');
  floatingButton.appendChild(buttonIcon);
  floatingButton.appendChild(tooltip);

  const sidebarContainer = document.createElement('div');
  sidebarContainer.id = 'sidebar-container';
  sidebarContainer.className = 'collapsed';
  const switcher = document.createElement('aside');
  switcher.id = 'search-switcher';
  const engineList = document.createElement('ul');
  const bookmarkList = document.createElement('ul');
  bookmarkList.id = 'bookmark-list';
  switcher.appendChild(engineList);
  switcher.appendChild(bookmarkList);
  sidebarContainer.appendChild(switcher);
  shadow.appendChild(floatingButton);
  shadow.appendChild(sidebarContainer);

  let cachedSelectedText = '';
  let isFloatingBallEnabled = true;
  // 选中引擎来自扩展存储（chrome.storage.local），而非宿主页面 localStorage
  let selectedEngineName = 'google';

  function getSelectedText(): string {
    const selection = window.getSelection();
    const selectedText = selection?.toString().trim() ?? '';
    if (!selection || selection.rangeCount === 0) return selectedText;
    const container = selection.getRangeAt(0).commonAncestorContainer;
    if (extensionContainer.contains(container) || shadow.contains(container)) return '';
    return selectedText;
  }

  function getSearchText(): string {
    return cachedSelectedText || getSearchQuery() || getSelectedText() || '';
  }

  function currentEngineName(): string {
    return selectedEngineName;
  }

  function renderEngineList(): void {
    const selected = currentEngineName().toLowerCase();
    engineList.innerHTML = '';
    for (const engine of FLOATING_ENGINES.filter((item) => item.shortcut !== '9')) {
      const li = document.createElement('li');
      li.dataset.url = engine.url;
      li.dataset.engine = engine.name;
      li.dataset.shortcut = engine.shortcut;
      if (engine.name === selected) li.classList.add('selected');
      const img = document.createElement('img');
      img.src = iconUrl(engine.icon);
      img.alt = engine.label;
      const label = document.createElement('span');
      label.textContent = engine.label;
      const key = document.createElement('span');
      key.className = 'shortcut-key';
      key.textContent = `Alt+${engine.shortcut}`;
      li.appendChild(img);
      li.appendChild(label);
      li.appendChild(key);
      li.addEventListener('mousedown', () => {
        cachedSelectedText = getSelectedText();
      });
      li.addEventListener('click', () => openSearch(engine));
      engineList.appendChild(li);
    }
  }

  function openSearch(engine: FloatingSearchItem): void {
    const query = getSearchText().trim();
    const url = `${engine.url}${encodeURIComponent(query)}`;
    window.open(url, '_blank', 'noopener');
    selectedEngineName = engine.name;
    void setLocal({ selectedSearchEngine: engine.name });
    engineList.querySelectorAll('li').forEach((li) => {
      li.classList.toggle('selected', (li as HTMLElement).dataset.engine === engine.name);
    });
  }

  function renderBookmarkItems(nodes: BookmarkNode[]): void {
    bookmarkList.innerHTML = '';
    const walk = (list: BookmarkNode[]): void => {
      for (const node of list) {
        if (node.url) {
          if (!isSafeNavigationUrl(node.url)) continue;
          const li = document.createElement('li');
          li.className = 'bookmark-item';
          const a = document.createElement('a');
          a.className = 'bookmark-link';
          a.href = node.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          const icon = document.createElement('img');
          icon.className = 'bookmark-icon';
          icon.src = faviconFor(node.url);
          icon.alt = '';
          icon.addEventListener('error', () => {
            icon.src = iconUrl('images/placeholder-icon.svg');
          });
          const title = document.createElement('span');
          title.className = 'bookmark-title';
          title.textContent = node.title || node.url;
          a.appendChild(icon);
          a.appendChild(title);
          li.appendChild(a);
          bookmarkList.appendChild(li);
        } else if (node.children?.length) {
          walk(node.children);
        }
      }
    };
    walk(nodes);
  }

  async function refreshBookmarks(): Promise<void> {
    try {
      const defaultFolders = await getSync('defaultFolders');
      const lastViewed = await getLocal<string>('lastViewedFolder', '');
      const folderId =
        (lastViewed && defaultFolders.items?.some((item) => item.id === lastViewed) ? lastViewed : '') ||
        defaultFolders.items?.[0]?.id ||
        '1';
      const response = await sendMessage<{ success?: boolean; children?: BookmarkNode[]; folder?: BookmarkNode }>(
        { action: 'getBookmarkFolder', folderId },
      );
      if (response?.success) {
        if (response.children) {
          renderBookmarkItems(response.children);
          return;
        }
        if (response.folder?.url) {
          renderBookmarkItems([response.folder]);
          return;
        }
      }
      const fallback = await sendMessage<{ bookmarks?: BookmarkNode[] }>({ action: 'fetchBookmarks' });
      const roots = fallback?.bookmarks ?? [];
      if (roots.length > 0) renderBookmarkItems(roots);
    } catch (error) {
      console.warn('[TabMarkBookmarkX content] refreshBookmarks failed:', error);
    }
  }

  function updateFloatingBallVisibility(enabled: boolean): void {
    isFloatingBallEnabled = enabled;
    floatingButton.style.display = enabled ? 'flex' : 'none';
    if (!enabled) sidebarContainer.classList.add('collapsed');
  }

  floatingButton.addEventListener('click', (event) => {
    if (event.altKey) {
      void sendMessage({ action: 'openSidePanel' });
      return;
    }
    if (!isFloatingBallEnabled) return;
    sidebarContainer.classList.remove('collapsed');
  });
  sidebarContainer.addEventListener('mouseleave', () => {
    sidebarContainer.classList.add('collapsed');
  });
  const closeButton = tooltip.querySelector<HTMLButtonElement>('.tooltip-close');
  closeButton?.addEventListener('click', (event) => {
    event.stopPropagation();
    tooltip.classList.add('hidden');
    void setLocal({ hideFloatingTooltip: true });
  });
  tooltip.addEventListener('click', (event) => event.stopPropagation());

  chrome.runtime.onMessage.addListener((request: MessageRequest, _sender, sendResponse) => {
    if (request.action === 'updateFloatingBall') {
      updateFloatingBallVisibility(request.enabled !== false);
      sendResponse({ success: true });
    } else if (request.action === 'updateBookmarkDisplay' || request.action === 'loadDefaultBookmark') {
      void refreshBookmarks();
    }
  });

  chrome.storage?.onChanged?.addListener((changes, areaName) => {
    if (areaName === 'sync' && changes.enableFloatingBall) {
      updateFloatingBallVisibility(changes.enableFloatingBall.newValue !== false);
    }
    if (areaName === 'local' && changes.selectedSearchEngine) {
      const next = changes.selectedSearchEngine.newValue;
      if (typeof next === 'string' && next) {
        selectedEngineName = next;
        renderEngineList();
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!event.altKey || event.ctrlKey || event.metaKey) return;
    const selected = getSelectedText();
    if (!selected) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      const engines = [...ALL_ENGINES, ...loadCustomEngines()].slice(0, 8);
      const urls = filterSafeUrls(engines.map((engine) => getSearchUrl(engine, selected)));
      if (urls.length === 0) return;
      void sendMessage({ action: 'openMultipleTabsAndGroup', urls, groupName: selected.slice(0, 40) });
      return;
    }
    if (/^[1-9]$/.test(event.key)) {
      const engine = FLOATING_ENGINES.find((item) => item.shortcut === event.key);
      if (!engine) return;
      event.preventDefault();
      cachedSelectedText = selected;
      openSearch(engine);
    }
  });

  void (async () => {
    const enabled = await getSync('enableFloatingBall');
    const hideTooltip = await getLocal<boolean>('hideFloatingTooltip', false);
    selectedEngineName = (await getLocal<string>('selectedSearchEngine', 'google')) || 'google';
    if (hideTooltip) tooltip.classList.add('hidden');
    updateFloatingBallVisibility(enabled !== false);
    renderEngineList();
    await refreshBookmarks();
  })();

  autoFillAiSite();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initContentScript, { once: true });
} else {
  initContentScript();
}

export {};
