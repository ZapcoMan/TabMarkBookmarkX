import { sendMessage } from '@/shared/messaging';

const NAV_BAR_ID = 'sidepanel-navigation-bar';

function isSidePanelTargetPage(): boolean {
  const params = new URLSearchParams(window.location.search);
  const hasParam =
    params.get('sidepanel_view') === 'true' || params.get('is_sidepanel') === 'true';
  if (!hasParam) return false;
  const path = window.location.pathname;
  if (path.endsWith('/sidepanel/index.html') || path.endsWith('/sidepanel.html')) return false;
  if (path.endsWith('/newtab/index.html')) return false;
  if (document.querySelector('#sidebar-container')) return false;
  return true;
}

function appendSidePanelParam(url: string): string {
  try {
    const parsed = new URL(url, window.location.href);
    parsed.searchParams.set('sidepanel_view', 'true');
    return parsed.toString();
  } catch {
    return url;
  }
}

function injectStyles(): HTMLStyleElement {
  const existing = document.getElementById('sidepanel-nav-styles');
  if (existing) return existing as HTMLStyleElement;
  const style = document.createElement('style');
  style.id = 'sidepanel-nav-styles';
  style.textContent = `
    body.has-sidepanel-nav { margin-top: 32px !important; }
    body.has-sidepanel-nav.nav-compact-mode { margin-top: 4px !important; }
    .sidepanel-nav-bar {
      position: fixed; top: 0; left: 0; right: 0; height: 32px;
      background: rgba(248,249,250,.95); border-bottom: 1px solid #dee2e6;
      display: flex; align-items: center; gap: 2px; padding: 0 8px;
      z-index: 99999 !important; box-sizing: border-box;
      transition: transform .3s, opacity .3s;
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    }
    .sidepanel-nav-bar.compact-mode { transform: translateY(-28px); }
    .sidepanel-nav-bar.compact-mode:hover { transform: translateY(0); }
    .sidepanel-nav-bar button {
      width: 26px; height: 26px; border: none; background: transparent; cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; color: #475569; border-radius: 4px;
    }
    .sidepanel-nav-bar button:hover { background: #e2e8f0; color: #0f172a; }
    .sidepanel-nav-bar button:disabled { opacity: .35; cursor: default; }
    .sidepanel-nav-bar .url-display {
      flex: 1; margin: 0 8px; font-size: 11px; color: #666;
      overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
    }
    .sidepanel-nav-bar .toggle-compact {
      position: absolute; bottom: -14px; left: 50%; transform: translateX(-50%);
      width: 28px; height: 14px; border: 1px solid #dee2e6; border-top: none;
      border-radius: 0 0 14px 14px; background: rgba(248,249,250,.95);
      display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 9px; color: #64748b;
    }
    @media (prefers-color-scheme: dark) {
      .sidepanel-nav-bar { background: rgba(41,42,45,.95); border-bottom-color: #3c4043; }
      .sidepanel-nav-bar .url-display { color: #e8eaed; }
      .sidepanel-nav-bar button { color: #e8eaed; }
      .sidepanel-nav-bar button:hover { background: #3c4043; }
      .sidepanel-nav-bar .toggle-compact { background: rgba(41,42,45,.95); border-color: #3c4043; color: #e8eaed; }
    }
  `;
  document.head.appendChild(style);
  return style;
}

function svgIcon(path: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="${path}"/></svg>`;
}

function createNavButton(title: string, path: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = title;
  button.setAttribute('aria-label', title);
  button.innerHTML = svgIcon(path);
  return button;
}

function createNavBar(): HTMLElement {
  const navBar = document.createElement('div');
  navBar.className = 'sidepanel-nav-bar';
  navBar.id = NAV_BAR_ID;

  const homeButton = createNavButton('返回书签列表', 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z');
  homeButton.className = 'nav-home';
  const backButton = createNavButton('返回上一页', 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z');
  backButton.className = 'nav-back';
  backButton.disabled = true;
  const forwardButton = createNavButton('前进到下一页', 'M8.59 16.59 10 18l6-6-6-6-1.41 1.41L13.17 12z');
  forwardButton.className = 'nav-forward';
  forwardButton.disabled = true;
  const refreshButton = createNavButton('刷新页面', 'M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z');
  refreshButton.className = 'nav-refresh';
  const openButton = createNavButton('在新标签页中打开', 'M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z');
  openButton.className = 'nav-open-new';

  const urlDisplay = document.createElement('div');
  urlDisplay.className = 'url-display';
  urlDisplay.textContent = window.location.href;

  const toggleCompact = document.createElement('div');
  toggleCompact.className = 'toggle-compact';
  toggleCompact.title = '切换导航栏模式';
  toggleCompact.innerHTML = svgIcon('M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z');

  navBar.append(homeButton, backButton, forwardButton, refreshButton, openButton, urlDisplay, toggleCompact);

  homeButton.addEventListener('click', () => {
    void sendMessage({ action: 'navigateHome' });
  });
  backButton.addEventListener('click', () => {
    void sendMessage({ action: 'navigateBack' });
  });
  forwardButton.addEventListener('click', () => {
    void sendMessage({ action: 'navigateForward' });
  });
  refreshButton.addEventListener('click', () => {
    window.location.href = appendSidePanelParam(window.location.href);
  });
  openButton.addEventListener('click', () => {
    try {
      if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
        void chrome.tabs.create({ url: window.location.href });
      } else {
        window.open(window.location.href, '_blank');
      }
    } catch {
      window.open(window.location.href, '_blank');
    }
  });
  toggleCompact.addEventListener('click', () => {
    const compact = navBar.classList.toggle('compact-mode');
    document.body.classList.toggle('nav-compact-mode', compact);
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        void chrome.storage.local.set({ sidepanel_nav_compact_mode: compact });
      } else {
        localStorage.setItem('sidepanel_nav_compact_mode', String(compact));
      }
      localStorage.setItem('sidepanel_nav_compact_mode', String(compact));
    } catch {
      // ignore
    }
  });

  return navBar;
}

function ensureNavBar(): HTMLElement | null {
  if (!isSidePanelTargetPage()) return null;
  let navBar = document.getElementById(NAV_BAR_ID);
  if (!navBar) {
    injectStyles();
    navBar = createNavBar();
    document.body.insertBefore(navBar, document.body.firstChild);
    document.body.classList.add('has-sidepanel-nav');
    void restoreCompactMode(navBar);
  }
  return navBar;
}

async function restoreCompactMode(navBar: HTMLElement): Promise<void> {
  try {
    let compact = false;
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const stored = await chrome.storage.local.get('sidepanel_nav_compact_mode');
      compact = stored.sidepanel_nav_compact_mode === true;
    } else {
      compact = localStorage.getItem('sidepanel_nav_compact_mode') === 'true';
    }
    if (compact) {
      navBar.classList.add('compact-mode');
      document.body.classList.add('nav-compact-mode');
    }
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const history = await chrome.storage.local.get(['sidePanelHistory', 'sidePanelCurrentIndex']);
      const list = Array.isArray(history.sidePanelHistory) ? (history.sidePanelHistory as string[]) : [];
      const index =
        typeof history.sidePanelCurrentIndex === 'number' ? (history.sidePanelCurrentIndex as number) : 0;
      applyNavState(navBar, index > 0, index < list.length - 1);
    } else {
      const state = await sendMessage<{ canGoBack?: boolean; canGoForward?: boolean }>({
        action: 'getNavigationState',
      });
      if (state) applyNavState(navBar, state.canGoBack === true, state.canGoForward === true);
    }
  } catch {
    // ignore
  }
}

function applyNavState(navBar: HTMLElement, canGoBack: boolean, canGoForward: boolean): void {
  const back = navBar.querySelector<HTMLButtonElement>('.nav-back');
  const forward = navBar.querySelector<HTMLButtonElement>('.nav-forward');
  if (back) back.disabled = !canGoBack;
  if (forward) forward.disabled = !canGoForward;
}

function handleLinkClicks(): void {
  document.addEventListener(
    'click',
    (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      const target = event.target as HTMLElement | null;
      const link = target?.closest('a');
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:')) return;
      if (link.target === '_blank') return;
      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (!/^https?:$/.test(url.protocol)) return;
      url.searchParams.set('sidepanel_view', 'true');
      link.href = url.toString();
      void sendMessage({ action: 'updateSidePanelHistory', url: url.toString(), source: 'in_page_navigation' });
    },
    true,
  );
}

function start(): void {
  if (!isSidePanelTargetPage()) return;
  if (typeof chrome === 'undefined' || !chrome.runtime?.id) return;

  if (document.body) {
    ensureNavBar();
  } else {
    window.addEventListener('DOMContentLoaded', () => ensureNavBar(), { once: true });
  }
  window.addEventListener('load', () => ensureNavBar(), { once: true });
  handleLinkClicks();

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message && message.action === 'updateNavigationState') {
      const navBar = document.getElementById(NAV_BAR_ID) ?? ensureNavBar();
      if (navBar) applyNavState(navBar, message.canGoBack === true, message.canGoForward === true);
      sendResponse({ success: true, message: 'Navigation state updated' });
      return true;
    }
    if (message && message.action === 'sidepanelNavigation') {
      ensureNavBar();
      sendResponse({ success: true, message: 'Sidepanel navigation message received' });
      return true;
    }
    return false;
  });

  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts += 1;
    ensureNavBar();
    if (attempts >= 5) window.clearInterval(timer);
  }, 1000);
}

start();

export {};
