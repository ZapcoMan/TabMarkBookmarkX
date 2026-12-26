import type { SyncSettings } from './types';

export const APP_NAME = 'TabMarkBookmarkX';
export const SIDEPANEL_PATH = 'src/sidepanel/index.html';
export const NEWTAB_PATH = 'src/newtab/index.html';

export const SYNC_DEFAULTS: SyncSettings = {
  openInNewTab: true,
  sidepanelOpenInNewTab: true,
  sidepanelOpenInSidepanel: false,
  enableFloatingBall: true,
  enableQuickLinks: true,
  enableWheelSwitching: false,
  bookmarkWidth: 190,
  bookmarkCardHeight: 48,
  bookmarkContainerWidth: 85,
  searchBoxWidth: 580,
  showSearchBox: false,
  showWelcomeMessage: true,
  enableCustomWelcomeMessage: false,
  customWelcomeMessage: '',
  welcomeUserName: '',
  showFooter: true,
  showHistoryLink: true,
  showDownloadsLink: true,
  showPasswordsLink: true,
  showExtensionsLink: true,
  showHistorySuggestions: true,
  showBookmarkSuggestions: true,
  openSearchInNewTab: true,
  defaultFolders: { items: [] },
  fixedShortcuts: [],
  blacklist: [],
};

export const SYNC_KEYS = Object.keys(SYNC_DEFAULTS) as (keyof SyncSettings)[];

export const STORAGE_KEYS = {
  defaultBookmarkId: 'defaultBookmarkId',
  lastViewedFolder: 'lastViewedFolder',
  lastViewedTime: 'lastViewedTime',
  sidePanelHistory: 'sidePanelHistory',
  sidePanelCurrentIndex: 'sidePanelCurrentIndex',
  sidePanelNavCompact: 'sidepanel_nav_compact_mode',
  sidePanelNavData: 'sidePanelNavData',
  hideFloatingTooltip: 'hideFloatingTooltip',
  userSearchBehavior: 'userSearchBehavior',
  theme: 'theme',
  selectedBackground: 'selectedBackground',
  useDefaultBackground: 'useDefaultBackground',
  originalWallpaper: 'originalWallpaper',
  userWallpapers: 'userWallpapers',
  userName: 'userName',
  sidebarCollapsed: 'sidebarCollapsed',
  selectedSearchEngine: 'selectedSearchEngine',
  enabledSearchEngines: 'enabledSearchEngines',
  customSearchEngines: 'customSearchEngines',
  quickLinksCache: 'quickLinksCache',
  bookmarkColors: 'bookmark-colors-v2',
  orderedSearchEngines: 'orderedSearchEngines',
} as const;

export const GRADIENT_BACKGROUNDS = [
  'gradient-background-1',
  'gradient-background-2',
  'gradient-background-3',
  'gradient-background-4',
  'gradient-background-5',
  'gradient-background-6',
  'gradient-background-7',
] as const;

export const DEFAULT_BACKGROUND_CLASS = 'gradient-background-7';

export const PRESET_WALLPAPERS = Array.from({ length: 10 }, (_, idx) => {
  const n = idx + 1;
  const titles = [
    'Foggy Forest',
    'Quiet Lake',
    'Misty Mountains',
    'Golden Dunes',
    'Starry Night',
    'Green Valley',
    'Ocean Breeze',
    'Snowy Peaks',
    'Sunset Glow',
    'City Lights',
  ];
  return {
    url: `/images/wallpapers/wallpaper-${n}.jpg`,
    title: titles[idx] ?? `Wallpaper ${n}`,
  };
});

export const BING_API_URL =
  'https://cn.bing.com/HPImageArchive.aspx?format=js&idx=0&n=4&mkt=zh-CN&uhd=1&uhdwidth=3840&uhdheight=2160';

export const CLEANUP_EXTENSION = {
  ID: 'aeehapalakdoclgmfeondmephgiandef',
  STORE_URL:
    'https://chromewebstore.google.com/detail/lazycat-bookmark-cleaner/aeehapalakdoclgmfeondmephgiandef',
};

export const MAX_QUICK_LINKS = 10;
export const MAX_DEFAULT_FOLDERS = 8;
