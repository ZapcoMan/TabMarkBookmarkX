<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import SearchBar from '@/components/layout/SearchBar.vue';
import QuickLinks from '@/components/layout/QuickLinks.vue';
import SidebarFolderNode from '@/components/layout/SidebarFolderNode.vue';
import WelcomeMessage from '@/components/layout/WelcomeMessage.vue';
import YearProgress from '@/components/layout/YearProgress.vue';
import SpecialLinks from '@/components/layout/SpecialLinks.vue';
import BookmarkGrid from '@/components/bookmarks/BookmarkGrid.vue';
import DefaultFoldersTabs from '@/components/bookmarks/DefaultFoldersTabs.vue';
import EditBookmarkDialog from '@/components/bookmarks/EditBookmarkDialog.vue';
import EditFolderDialog from '@/components/bookmarks/EditFolderDialog.vue';
import SettingsSidebar from '@/components/settings/SettingsSidebar.vue';
import SearchEngineDialog from '@/components/search/SearchEngineDialog.vue';
import ConfirmDialog from '@/components/common/ConfirmDialog.vue';
import QrDialog from '@/components/common/QrDialog.vue';
import ContextMenu from '@/components/common/ContextMenu.vue';
import ToastHost from '@/components/common/ToastHost.vue';
import FeatureTips from '@/components/common/FeatureTips.vue';
import { t } from '@/shared/i18n';
import type { QuickLinkItem } from '@/shared/types';
import { isEmbeddableUrl } from '@/shared/url-safety';
import { useBookmarksStore } from '@/stores/bookmarks';
import { useQuickLinksStore } from '@/stores/quickLinks';
import { useSearchStore } from '@/stores/search';
import { useSettingsStore } from '@/stores/settings';
import { useThemeStore } from '@/stores/theme';
import { useUiStore } from '@/stores/ui';
import { useWallpaperStore } from '@/stores/wallpaper';
import { useFeatureTips } from '@/composables/useFeatureTips';
import { useGestureNavigation } from '@/composables/useGestureNavigation';
import { useOpenUrl } from '@/composables/useOpenUrl';
import { copyText } from '@/utils/qr';
import { collectBookmarkUrls, findNodeById } from '@/utils/bookmarks';
import { filterSafeUrls } from '@/shared/url-safety';

const props = withDefaults(defineProps<{ sidepanel?: boolean }>(), { sidepanel: false });

const settingsStore = useSettingsStore();
const theme = useThemeStore();
const wallpaper = useWallpaperStore();
const bookmarks = useBookmarksStore();
const searchStore = useSearchStore();
const quickLinks = useQuickLinksStore();
const ui = useUiStore();
const featureTips = useFeatureTips();
const { openUrl, openNewWindow } = useOpenUrl();

// 侧栏 iframe 仅允许 http/https，阻断 javascript: 书签与内部页在扩展上下文执行/被嵌入
const safeSideFrameUrl = computed(() => (isEmbeddableUrl(ui.sideFrameUrl) ? ui.sideFrameUrl : ''));

const mainRef = ref<HTMLElement | null>(null);
const welcomeRef = ref<InstanceType<typeof WelcomeMessage> | null>(null);
let lastWheelTime = 0;
let refreshTimer: number | undefined;
let tipsTimer: number | undefined;

function scheduleBookmarkRefresh(): void {
  if (refreshTimer) window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => {
    void bookmarks.refresh();
  }, 160);
}

async function goParentFolder(): Promise<void> {
  if (bookmarks.currentFolderId === '1') return;
  const crumbs = bookmarks.breadcrumbs;
  if (crumbs.length > 1) {
    const parent = crumbs[crumbs.length - 2];
    if (parent) await bookmarks.openFolder(parent.id);
  }
}

useGestureNavigation(goParentFolder);

function handleWheel(event: WheelEvent): void {
  if (!settingsStore.settings.enableWheelSwitching || bookmarks.defaultFolders.length < 2) return;
  const target = event.target as HTMLElement | null;
  if (
    target?.closest(
      '#bookmarks-list, .search-container, .search-suggestions, .search-suggestions-wrapper, .settings-sidebar, .modal, input, textarea, select, #categories-list',
    )
  ) {
    return;
  }
  if (Math.abs(event.deltaY) < 20) return;
  const now = Date.now();
  if (now - lastWheelTime < 300) return;
  lastWheelTime = now;
  const folders = bookmarks.defaultFolders;
  let index = folders.findIndex((item) => item.id === bookmarks.currentFolderId);
  if (index < 0) index = 0;
  const nextIndex = (index + (event.deltaY > 0 ? 1 : -1) + folders.length) % folders.length;
  const nextFolder = folders[nextIndex];
  if (nextFolder) void bookmarks.openFolder(nextFolder.id);
}

function copyWithToast(text: string): void {
  void copyText(text).then((ok) => {
    ui.showToast(t(ok ? 'linkCopied' : 'copyLinkFailed', ok ? '链接已复制' : '复制失败'));
  });
}

function buildBookmarkMenu(bookmark: { id: string; title: string; url: string }): void {
  ui.contextMenu.items = [
    {
      label: t('openInNewTab', '在新标签页中打开'),
      icon: 'open_in_new',
      action: () => void openUrl(bookmark.url, { forceNewTab: true }),
    },
    {
      label: t('openInNewWindow', '在新窗口中打开'),
      icon: 'launch',
      action: () => void openNewWindow(bookmark.url, false),
    },
    {
      label: t('openInIncognito', '在无痕窗口中打开'),
      icon: 'visibility_off',
      action: () => void openNewWindow(bookmark.url, true),
    },
    { label: '', divider: true },
    {
      label: t('edit', '编辑'),
      icon: 'edit',
      action: () => ui.openEditBookmark({ id: bookmark.id, title: bookmark.title, url: bookmark.url }),
    },
    {
      label: t('delete', '删除'),
      icon: 'delete',
      danger: true,
      action: () => {
        ui.askConfirm(
          t('confirmDeleteTitle', '确认删除'),
          t('confirmDeleteBookmark', `确定要删除书签「${bookmark.title}」吗？`),
          async () => {
            const ok = await bookmarks.removeBookmark(bookmark.id);
            ui.showToast(t(ok ? 'deleteSuccess' : 'deleteFailed', ok ? '删除成功' : '删除失败'));
          },
        );
      },
    },
    { label: '', divider: true },
    {
      label: t('copyLink', '复制链接'),
      icon: 'content_copy',
      action: () => copyWithToast(bookmark.url),
    },
    {
      label: t('qrCode', '生成二维码'),
      icon: 'qr_code',
      action: () => ui.openQr(bookmark.url, bookmark.title),
    },
  ];
  ui.contextMenu.visible = true;
}

function buildFolderMenu(folder: { id: string; title: string }): void {
  const isDefault = bookmarks.defaultFolders.some((item) => item.id === folder.id);
  const isSystemRoot = ['0', '1', '2', '3'].includes(folder.id);
  ui.contextMenu.items = [
    {
      label: t('openFolder', '打开文件夹'),
      icon: 'folder',
      action: () => void bookmarks.openFolder(folder.id),
    },
    {
      label: t('openAllBookmarks', '打开全部书签'),
      icon: 'open_in_new',
      action: () => {
        const node = findNodeById(bookmarks.tree, folder.id);
        const count = node ? filterSafeUrls(collectBookmarkUrls(node)).length : 0;
        if (count === 0) {
          ui.showToast(t('noBookmarksInFolder', '该文件夹内没有可打开的书签'));
          return;
        }
        ui.askConfirm(
          t('openAllBookmarks', '打开全部书签'),
          t('openAllBookmarksConfirm', `即将打开 ${count} 个标签页，是否继续？`),
          () => {
            void bookmarks.openAllBookmarks(folder.id).then((opened) => {
              if (opened === 0) ui.showToast(t('noBookmarksInFolder', '该文件夹内没有可打开的书签'));
            });
          },
          t('openAllBookmarksConfirmButton', '打开'),
        );
      },
    },
    {
      label: isDefault ? t('removeDefaultFolder', '取消默认文件夹') : t('setAsDefaultFolder', '设为默认文件夹'),
      icon: isDefault ? 'keep_off' : 'keep',
      action: () => {
        void bookmarks.toggleDefaultFolder({ id: folder.id, title: folder.title }).then((result) => {
          if (result === 'added') ui.showToast(t('addedToDefaultFolders', '已添加到默认文件夹'));
          else if (result === 'removed') ui.showToast(t('removedFromDefaultFolders', '已从默认文件夹移除'));
          else ui.showToast(t('maxDefaultFoldersReached', '最多只能设置 8 个默认文件夹'));
        });
      },
    },
    ...(isSystemRoot
      ? []
      : [
          { label: '', divider: true },
          {
            label: t('renameFolder', '重命名文件夹'),
            icon: 'edit',
            action: () => ui.openEditFolder({ id: folder.id, title: folder.title }),
          },
          {
            label: t('delete', '删除'),
            icon: 'delete',
            danger: true,
            action: () => {
              ui.askConfirm(
                t('confirmDeleteTitle', '确认删除'),
                t('confirmDeleteFolder', `确定要删除文件夹「${folder.title}」及其中的所有内容吗？`),
                async () => {
                  const ok = await bookmarks.removeFolder(folder.id);
                  ui.showToast(t(ok ? 'deleteSuccess' : 'deleteFailed', ok ? '删除成功' : '删除失败'));
                },
              );
            },
          },
        ]),
  ];
  ui.contextMenu.visible = true;
}

function buildQuickLinkMenu(item: QuickLinkItem): void {
  const items = [
    {
      label: t('openInNewTab', '在新标签页中打开'),
      icon: 'open_in_new',
      action: () => void openUrl(item.url, { forceNewTab: true }),
    },
    {
      label: t('openInNewWindow', '在新窗口中打开'),
      icon: 'launch',
      action: () => void openNewWindow(item.url, false),
    },
    {
      label: t('openInIncognito', '在无痕窗口中打开'),
      icon: 'visibility_off',
      action: () => void openNewWindow(item.url, true),
    },
    { label: '', divider: true },
  ] as typeof ui.contextMenu.items;
  if (item.isFixed && item.fixedId) {
    items.push({
      label: t('edit', '编辑'),
      icon: 'edit',
      action: () => {
        if (item.fixedId) {
          ui.openEditBookmark(
            { id: item.fixedId, title: item.name, url: item.url },
            undefined,
            'quickLink',
            item.fixedId,
          );
        }
      },
    });
  }
  items.push({
    label: t('delete', '删除'),
    icon: 'delete',
    danger: true,
    action: () => {
      ui.askConfirm(
        t('confirmDeleteTitle', '确认删除'),
        t('confirmDeleteQuickLink', `确定要删除快捷链接「${item.name}」吗？`),
        async () => {
          await quickLinks.removeQuickLink(item);
          ui.showToast(t('deleteSuccess', '删除成功'));
        },
      );
    },
  });
  items.push(
    { label: '', divider: true },
    {
      label: t('copyLink', '复制链接'),
      icon: 'content_copy',
      action: () => copyWithToast(item.url),
    },
    {
      label: t('qrCode', '生成二维码'),
      icon: 'qr_code',
      action: () => ui.openQr(item.url, item.name),
    },
  );
  ui.contextMenu.items = items;
  ui.contextMenu.visible = true;
}

function handleContextMenu(event: MouseEvent): void {
  const target = event.target as HTMLElement | null;
  if (!target) return;

  const folderCard = target.closest('.bookmark-folder') as HTMLElement | null;
  if (folderCard?.dataset.id) {
    const folderId = folderCard.dataset.id;
    const node = bookmarks.children.find((item) => item.id === folderId);
    if (node) {
      event.preventDefault();
      event.stopPropagation();
      buildFolderMenu({ id: node.id, title: node.title });
      ui.contextMenu.x = Math.min(event.clientX, window.innerWidth - 220);
      ui.contextMenu.y = Math.min(event.clientY, window.innerHeight - 320);
    }
    return;
  }

  const bookmarkCard = target.closest('.bookmark-card') as HTMLElement | null;
  if (bookmarkCard?.dataset.id) {
    const id = bookmarkCard.dataset.id;
    const node = bookmarks.children.find((item) => item.id === id);
    if (node?.url) {
      event.preventDefault();
      event.stopPropagation();
      buildBookmarkMenu({ id: node.id, title: node.title, url: node.url });
      ui.contextMenu.x = Math.min(event.clientX, window.innerWidth - 220);
      ui.contextMenu.y = Math.min(event.clientY, window.innerHeight - 360);
    }
    return;
  }

  const quickItem = target.closest('.quick-link-item-container') as HTMLElement | null;
  if (quickItem?.dataset.url) {
    const item = quickLinks.items.find((link) => link.url === quickItem.dataset.url);
    if (item) {
      event.preventDefault();
      event.stopPropagation();
      buildQuickLinkMenu(item);
      ui.contextMenu.x = Math.min(event.clientX, window.innerWidth - 220);
      ui.contextMenu.y = Math.min(event.clientY, window.innerHeight - 360);
    }
    return;
  }

  const folderTab = target.closest('.folder-tab[data-folder-id]') as HTMLElement | null;
  if (folderTab?.dataset.folderId) {
    const id = folderTab.dataset.folderId;
    const folder = bookmarks.defaultFolders.find((item) => item.id === id);
    if (folder) {
      event.preventDefault();
      event.stopPropagation();
      buildFolderMenu({ id: folder.id, title: folder.name });
    }
    return;
  }

  const sidebarLi = target.closest('#categories-list li[data-folder-id]') as HTMLElement | null;
  if (sidebarLi?.dataset.folderId) {
    const id = sidebarLi.dataset.folderId;
    const title = sidebarLi.dataset.title || sidebarLi.textContent?.trim() || '';
    event.preventDefault();
    event.stopPropagation();
    buildFolderMenu({ id, title });
    ui.contextMenu.x = Math.min(event.clientX, window.innerWidth - 220);
    ui.contextMenu.y = Math.min(event.clientY, window.innerHeight - 320);
  }
}

function onStorageChanged(changes: Record<string, chrome.storage.StorageChange>, areaName: string): void {
  if (areaName !== 'sync') return;
  if (changes.defaultFolders) {
    void bookmarks.init();
  }
  for (const key of Object.keys(changes)) {
    if (key in settingsStore.settings) {
      void settingsStore.load();
      break;
    }
  }
  if (changes.enableQuickLinks && changes.enableQuickLinks.newValue !== false) {
    void quickLinks.refresh();
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    ui.closeContextMenu();
  }
}

onMounted(async () => {
  if (props.sidepanel) document.body.classList.add('is-sidepanel');

  // 先注册监听器再 await，避免初始化期间卸载导致监听器泄漏
  document.addEventListener('contextmenu', handleContextMenu);
  window.addEventListener('keydown', onKeydown);
  mainRef.value?.addEventListener('wheel', handleWheel, { passive: true });
  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener(onStorageChanged);
  }
  if (typeof chrome !== 'undefined' && chrome.bookmarks) {
    chrome.bookmarks.onCreated.addListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onRemoved.addListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onChanged.addListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onMoved.addListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onChildrenReordered.addListener(scheduleBookmarkRefresh);
  }

  theme.init();
  wallpaper.init();
  searchStore.load();

  await Promise.all([settingsStore.load(), bookmarks.init()]);

  if (settingsStore.settings.enableQuickLinks !== false) {
    void quickLinks.refresh();
  }

  tipsTimer = window.setTimeout(() => {
    featureTips.init();
    welcomeRef.value?.refresh();
  }, 300);
});

onBeforeUnmount(() => {
  document.removeEventListener('contextmenu', handleContextMenu);
  window.removeEventListener('keydown', onKeydown);
  mainRef.value?.removeEventListener('wheel', handleWheel);
  if (refreshTimer) window.clearTimeout(refreshTimer);
  if (tipsTimer) window.clearTimeout(tipsTimer);
  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.removeListener(onStorageChanged);
  }
  if (typeof chrome !== 'undefined' && chrome.bookmarks) {
    chrome.bookmarks.onCreated.removeListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onRemoved.removeListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onChanged.removeListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onMoved.removeListener(scheduleBookmarkRefresh);
    chrome.bookmarks.onChildrenReordered.removeListener(scheduleBookmarkRefresh);
  }
});
</script>

<template>
  <div class="h-screen flex flex-col" id="tabmarkbookmarkx-app">
    <div id="sidebar-container" class="flex" :class="{ collapsed: ui.sidebarCollapsed }">
      <aside class="custom-width p-4 overflow-auto border-r border-gray-200 relative">
        <div id="sidebar-logo" class="mb-4">
          <img src="/images/logo.svg" alt="TabMarkBookmarkX Logo" id="logo-image" />
          <h1 id="logo-title">TabMarkX</h1>
        </div>
        <ul id="categories-list" class="space-y-2">
          <SidebarFolderNode v-for="folder in bookmarks.folderTree" :key="folder.id" :node="folder" :depth="0" />
        </ul>
      </aside>
      <main ref="mainRef" class="flex-1 bg-gray-50 p-8 overflow-auto flex flex-col">
        <div class="welcome-search-container">
          <div id="welcome-message" v-show="!sidepanel && settingsStore.settings.showWelcomeMessage !== false" style="visibility: visible">
            <WelcomeMessage ref="welcomeRef" />
          </div>
        </div>
        <div class="flex justify-between items-center mb-4">
          <SearchBar v-show="settingsStore.settings.showSearchBox === true" />
        </div>
        <div class="quick-links-wrapper" v-show="settingsStore.settings.enableQuickLinks !== false">
          <div id="quick-links" class="quick-links-container">
            <QuickLinks />
          </div>
        </div>
        <BookmarkGrid />
        <DefaultFoldersTabs />
        <EditBookmarkDialog />
        <EditFolderDialog />
        <footer v-show="!sidepanel && settingsStore.settings.showFooter !== false" class="bg-gray-50 text-center p-4 border-t border-gray-200 mt-4">
          <div id="year-progress" class="year-progress-container">
            <YearProgress />
          </div>
        </footer>
        <div
          id="side-panel-content"
          class="side-panel-content"
          :style="{ display: sidepanel && safeSideFrameUrl ? 'block' : 'none' }"
        >
          <button
            v-if="safeSideFrameUrl"
            type="button"
            class="back-to-links"
            style="position: fixed; top: 12px; left: 12px; z-index: 1001; padding: 6px 10px; border-radius: 6px; border: 1px solid #e2e8f0; background: #fff; cursor: pointer"
            @click="ui.closeSideFrame()"
          >
            ← {{ t('backToLinks', '返回书签') }}
          </button>
          <iframe
            id="side-panel-iframe"
            class="side-panel-iframe"
            :src="safeSideFrameUrl"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          ></iframe>
        </div>
      </main>
    </div>

    <div id="more-button-toast" class="toast">
      <p>{{ t('moreSearchSupportToast', '更多搜索支持正在开发中...') }}</p>
    </div>

    <SpecialLinks />
    <SettingsSidebar />
    <button id="toggle-sidebar" type="button" class="bg-gray-300 p-1 rounded-r-md" @click="ui.toggleSidebar()">
      {{ ui.sidebarCollapsed ? '>' : '<' }}
    </button>
    <ConfirmDialog />
    <QrDialog />
    <SearchEngineDialog />
    <ContextMenu />
    <ToastHost />
    <FeatureTips :visible="featureTips.state.visible" :message="featureTips.state.message" @close="featureTips.closeCurrent" />
  </div>
</template>
