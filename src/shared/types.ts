export interface BookmarkNode {
  id: string;
  parentId?: string;
  index?: number;
  url?: string;
  title: string;
  dateAdded?: number;
  dateGroupModified?: number;
  children?: BookmarkNode[];
}

export interface SearchEngine {
  name: string;
  labelKey: string;
  label: string;
  url: string;
  icon: string;
  category?: EngineCategory;
  isCustom?: boolean;
  aliases?: string[];
}

export type EngineCategory = 'ai' | 'search' | 'social';

export interface CustomEngine extends SearchEngine {
  isCustom: true;
  customId: string;
}

export interface DefaultFolderItem {
  id: string;
  name: string;
  order: number;
}

export interface DefaultFoldersData {
  items: DefaultFolderItem[];
  lastUpdated?: number;
}

export interface QuickLinkItem {
  url: string;
  name: string;
  icon: string;
  domain: string;
  isFixed?: boolean;
  fixedId?: string;
}

export interface FixedShortcut {
  id: string;
  name: string;
  url: string;
}

export interface BreadcrumbItem {
  id: string;
  title: string;
}

export interface SyncSettings {
  openInNewTab: boolean;
  sidepanelOpenInNewTab: boolean;
  sidepanelOpenInSidepanel: boolean;
  enableFloatingBall: boolean;
  enableQuickLinks: boolean;
  enableWheelSwitching: boolean;
  bookmarkWidth: number;
  bookmarkCardHeight: number;
  bookmarkContainerWidth: number;
  searchBoxWidth: number;
  showSearchBox: boolean;
  showWelcomeMessage: boolean;
  enableCustomWelcomeMessage: boolean;
  customWelcomeMessage: string;
  welcomeUserName: string;
  showFooter: boolean;
  showHistoryLink: boolean;
  showDownloadsLink: boolean;
  showPasswordsLink: boolean;
  showExtensionsLink: boolean;
  showHistorySuggestions: boolean;
  showBookmarkSuggestions: boolean;
  openSearchInNewTab: boolean;
  defaultFolders: DefaultFoldersData;
  fixedShortcuts: FixedShortcut[];
  blacklist: string[];
}

export interface BingWallpaper {
  url: string;
  title: string;
  copyright?: string;
  date?: string;
}

export type ThemeMode = 'light' | 'dark' | 'auto';

export interface MessageRequest {
  action: string;
  [key: string]: unknown;
}

export interface MessageResponse {
  success?: boolean;
  error?: string;
  warning?: string;
  message?: string;
  [key: string]: unknown;
}

export interface SidePanelNavState {
  history: string[];
  currentIndex: number;
}
