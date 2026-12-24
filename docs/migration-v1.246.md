# TabMarkBookmarkX v1.246 迁移文档（原生 JS → Vue 3 + TypeScript）

本项目 TabMarkBookmarkX 是基于上游项目 TabMark-Bookmark-New-Tab 二次开发完成的版本，上游项目地址（取自扩展「设置 → 关于」中的源代码链接）：https://github.com/Alanrk/TabMark-Bookmark-New-Tab

本文件记录 `v1.246` 基线与 Vue 3 + TypeScript 重写的对照约定，确保功能、UI、存储 key、消息协议与国际化保持兼容。

## 目录结构

| 位置 | 职责 |
|---|---|
| `src/newtab/` | 新标签页入口（`index.html`、`main.ts`、`App.vue`） |
| `src/sidepanel/` | 侧边栏入口（`index.html`、`main.ts`、`App.vue`） |
| `src/components/MainPage.vue` | 两个页面共用的主界面编排 |
| `src/background/index.ts` | MV3 service worker：安装初始化、消息路由、标签页/侧边栏控制 |
| `src/content/content.ts` | 内容脚本：悬浮球、选中文字搜索面板、书签侧栏 |
| `src/content/sidepanel-navigation.ts` | 内容脚本：侧边栏内页面导航栏 |
| `src/shared/` | 类型、存储封装、消息封装、i18n、图标、搜索引擎/壁纸常量 |
| `src/stores/` | Pinia stores：设置、主题、书签、搜索、快捷链接、壁纸、UI |
| `src/composables/` | 组合式函数：拖拽排序、功能提示、手势导航、虚拟/分页渲染 |
| `src/utils/` | 书签、颜色提取、二维码、URL 工具 |
| `src/styles/` | 复用原 `output.css`、`styles.css`、`sidepanel.css`（保持加载顺序） |
| `public/images/` | 原 `images/`，70 个图标/壁纸资源 |
| `public/_locales/` | 原 `_locales/`，9 种语言国际化 |

## 存储与协议兼容

- `chrome.storage.sync`：`openInNewTab`、`sidepanelOpenInNewTab`、`sidepanelOpenInSidepanel`、`enableFloatingBall`、`enableQuickLinks`、`enableWheelSwitching`、`bookmarkWidth`、`bookmarkCardHeight`、`bookmarkContainerWidth`、`showSearchBox`、`showWelcomeMessage`、`showFooter`、`showHistoryLink`、`showDownloadsLink`、`showPasswordsLink`、`showExtensionsLink`、`showHistorySuggestions`、`showBookmarkSuggestions`、`openSearchInNewTab`、`defaultFolders`、`fixedShortcuts`、`blacklist` 等。
- `chrome.storage.local`：`defaultBookmarkId`、`lastViewedFolder`、`lastViewedTime`、`sidePanelHistory`、`sidePanelCurrentIndex`、`sidepanel_nav_compact_mode`、`hideFloatingTooltip`、`userSearchBehavior` 等。
- `localStorage`：`theme`、`selectedBackground`、`useDefaultBackground`、`originalWallpaper`、`userWallpapers`、`userName`、`sidebarCollapsed`、`selectedSearchEngine`、`enabledSearchEngines`、`customSearchEngines`、`defaultBookmarkId`、`quickLinksCache`、`bookmark-colors-v2` 等。
- `chrome.runtime` 消息 action 保持原名：`fetchBookmarks`、`getBookmarkFolder`、`setDefaultBookmarkId`、`getDefaultBookmarkId`、`openMultipleTabsAndGroup`、`updateFloatingBallSetting`、`openSidePanel`、`navigateHome`、`navigateBack`、`navigateForward`、`getNavigationState`、`updateSidePanelHistory`、`openUrlInSidePanel`、`updateBookmarkDisplay`、`updateFloatingBall`、`updateNavigationState`、`sidepanelNavigation` 等。

## 功能对照

- 新标签页：书签文件夹侧栏树、面包屑导航、书签/文件夹卡片、拖拽排序、分页渲染、右键菜单（新标签页/新窗口/无痕/编辑/删除/复制/二维码/打开全部）、默认文件夹标签与滚轮切换、颜色提取。
- 搜索：21 个内置引擎、启用/禁用、自定义引擎、对比搜索（Ctrl/Cmd+Enter 全引擎分组打开）、历史/书签建议、Alt+1..9 快捷搜索。
- 快捷链接：最近/常访问站点聚合、固定快捷链接与黑名单、右键菜单/编辑/删除/二维码。
- 外观：浅色/深色/跟随系统、7 种渐变背景、预设壁纸、必应壁纸、上传压缩壁纸、重置。
- 设置中心：外观、布局、搜索、悬浮球、网站推荐、链接打开方式（含侧边栏模式）、书签清理、滚轮切换、快捷键、支持我们、关于。
- 侧边栏与内容脚本：`Alt/Cmd+B` 打开侧边栏及图标点击、页面悬浮球与工具栏、侧边栏内导航栏。

## 与旧版的差异与修正

- 修复旧版 `getDefaultBookmarkId` 使用未声明变量的问题，统一读写 `storage.local.defaultBookmarkId` 并兼容 `localStorage.defaultBookmarkId`。
- `lastViewedFolder` 统一写入并读取 `storage.local`，修复旧版从 `sync` 读取不一致。
- 移除死代码文件：`onboarding.js`、`navigation-handler.js`、`default-icon.png`、重复的 `src/_locales/zh_CN/messages.json`、未引用字体路径。
- 体积较大的旧库 `lodash.min.js` / `Sortable.min.js` / `qrcode.min.js` 改为 pnpm 依赖 `lodash-es` / `sortablejs` / `qrcode`。
