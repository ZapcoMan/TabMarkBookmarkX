import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { MAX_DEFAULT_FOLDERS, STORAGE_KEYS } from '@/shared/constants';
import { sendMessage } from '@/shared/messaging';
import { getLocal, getSync, setLocal, setSync } from '@/shared/storage';
import type { BookmarkNode, BreadcrumbItem, DefaultFolderItem, DefaultFoldersData } from '@/shared/types';
import {
  buildBookmarkIndex,
  collectBookmarkUrls,
  sortByIndex,
  toBookmarkNode,
} from '@/utils/bookmarks';
import { filterSafeUrls } from '@/shared/url-safety';

function hasBookmarksApi(): boolean {
  return typeof chrome !== 'undefined' && !!chrome.bookmarks;
}

function getDefaultTitle(id: string, title: string): string {
  if (title) return title;
  if (id === '1') return 'Bookmarks Bar';
  if (id === '2') return 'Other Bookmarks';
  return id;
}

export const useBookmarksStore = defineStore('bookmarks', () => {
  const tree = ref<BookmarkNode[]>([]);
  const currentFolderId = ref('1');
  const currentFolder = ref<BookmarkNode | null>(null);
  const children = ref<BookmarkNode[]>([]);
  const breadcrumbs = ref<BreadcrumbItem[]>([]);
  const defaultFolders = ref<DefaultFolderItem[]>([]);
  const defaultBookmarkId = ref<string | null>(null);
  const loading = ref(false);

  const folderTree = computed<BookmarkNode[]>(() => {
    const root = tree.value[0];
    if (!root?.children) return [];
    return root.children.filter((node) => !node.url);
  });
  const currentFolderTitle = computed(() => {
    const crumb = breadcrumbs.value[breadcrumbs.value.length - 1];
    return crumb?.title ?? '';
  });

  // 树结构加载后只构建一次索引，后续查找/回溯均为 O(1)/O(depth)
  const nodeIndex = computed<Map<string, BookmarkNode>>(() => buildBookmarkIndex(tree.value));

  function findInTree(id: string): BookmarkNode | null {
    return nodeIndex.value.get(id) ?? null;
  }

  function buildPath(id: string): BookmarkNode[] {
    const chain: BookmarkNode[] = [];
    const index = nodeIndex.value;
    let cursor = index.get(id) ?? null;
    let guard = 0;
    while (cursor && guard < 50) {
      chain.unshift(cursor);
      cursor = cursor.parentId ? index.get(cursor.parentId) ?? null : null;
      guard += 1;
    }
    return chain;
  }

  // 从根到当前文件夹的 id 集合，供侧边栏节点 O(1) 判断自身是否为当前路径祖先
  const currentPathIds = computed<Set<string>>(
    () => new Set(buildPath(currentFolderId.value).map((item) => item.id)),
  );

  async function loadTree(): Promise<void> {
    if (!hasBookmarksApi()) {
      tree.value = [];
      return;
    }
    try {
      const raw = await chrome.bookmarks.getTree();
      tree.value = raw.map(toBookmarkNode);
    } catch (error) {
      console.warn('[bookmarks] Failed to load tree:', error);
    }
  }

  async function openFolder(folderId: string): Promise<void> {
    loading.value = true;
    try {
      let node = findInTree(folderId);
      if (!node) {
        await loadTree();
        node = findInTree(folderId);
      }
      if (!node || node.url) {
        folderId = '1';
        node = findInTree('1');
      }
      if (!node && hasBookmarksApi()) {
        try {
          const [rawNode] = await chrome.bookmarks.get(folderId);
          if (rawNode) node = toBookmarkNode(rawNode);
        } catch {
          node = null;
        }
      }
      currentFolderId.value = node?.id ?? '1';
      currentFolder.value = node ?? null;
      children.value = sortByIndex(node?.children ?? []);
      breadcrumbs.value = buildPath(currentFolderId.value)
        .filter((item) => item.id !== '0')
        .map((item) => ({ id: item.id, title: getDefaultTitle(item.id, item.title) }));
      await setLocal({
        [STORAGE_KEYS.lastViewedFolder]: currentFolderId.value,
        [STORAGE_KEYS.lastViewedTime]: Date.now(),
      });
    } finally {
      loading.value = false;
    }
  }

  async function refresh(): Promise<void> {
    await loadTree();
    const exists = !!findInTree(currentFolderId.value);
    await openFolder(exists ? currentFolderId.value : '1');
  }

  async function init(): Promise<void> {
    await loadTree();
    const data = await getSync('defaultFolders');
    defaultFolders.value = sortDefaultFolders(data);
    const storedBookmarkId = await getLocal<string | null>(STORAGE_KEYS.defaultBookmarkId, null);
    defaultBookmarkId.value = storedBookmarkId ?? localStorage.getItem('defaultBookmarkId');
    const lastViewed = await getLocal<string>(STORAGE_KEYS.lastViewedFolder, '');
    let target = lastViewed;
    if (!target || !findInTree(target)) {
      target = defaultFolders.value[0]?.id ?? '1';
    }
    await openFolder(target || '1');
  }

  function sortDefaultFolders(data: DefaultFoldersData): DefaultFolderItem[] {
    return [...(data.items ?? [])].sort((a, b) => a.order - b.order);
  }

  async function persistDefaultFolders(items: DefaultFolderItem[]): Promise<void> {
    const sorted = [...items].sort((a, b) => a.order - b.order);
    defaultFolders.value = sorted;
    await setSync({ defaultFolders: { items: sorted, lastUpdated: Date.now() } });
  }

  async function toggleDefaultFolder(folder: { id: string; title: string }): Promise<'added' | 'removed' | 'max'> {
    const existing = defaultFolders.value.find((item) => item.id === folder.id);
    if (existing) {
      await persistDefaultFolders(defaultFolders.value.filter((item) => item.id !== folder.id));
      return 'removed';
    }
    if (defaultFolders.value.length >= MAX_DEFAULT_FOLDERS) return 'max';
    const maxOrder = defaultFolders.value.reduce((max, item) => Math.max(max, item.order), -1);
    await persistDefaultFolders([
      ...defaultFolders.value,
      { id: folder.id, name: getDefaultTitle(folder.id, folder.title), order: maxOrder + 1 },
    ]);
    return 'added';
  }

  async function setDefaultBookmark(id: string): Promise<void> {
    defaultBookmarkId.value = id;
    localStorage.setItem('defaultBookmarkId', id);
    await setLocal({ [STORAGE_KEYS.defaultBookmarkId]: id });
    await sendMessage({ action: 'setDefaultBookmarkId', defaultBookmarkId: id });
  }

  async function updateBookmark(id: string, changes: { title: string; url: string }): Promise<boolean> {
    if (!hasBookmarksApi()) return false;
    try {
      await chrome.bookmarks.update(id, changes);
      await refresh();
      return true;
    } catch (error) {
      console.warn('[bookmarks] update failed:', error);
      return false;
    }
  }

  async function renameFolder(id: string, title: string): Promise<boolean> {
    if (!hasBookmarksApi()) return false;
    try {
      await chrome.bookmarks.update(id, { title });
      await refresh();
      return true;
    } catch (error) {
      console.warn('[bookmarks] rename failed:', error);
      return false;
    }
  }

  async function removeBookmark(id: string): Promise<boolean> {
    if (!hasBookmarksApi()) return false;
    try {
      await chrome.bookmarks.remove(id);
      await refresh();
      return true;
    } catch (error) {
      console.warn('[bookmarks] remove failed:', error);
      return false;
    }
  }

  async function removeFolder(id: string): Promise<boolean> {
    if (!hasBookmarksApi()) return false;
    try {
      await chrome.bookmarks.removeTree(id);
      await loadTree();
      const exists = !!findInTree(currentFolderId.value);
      await openFolder(exists ? currentFolderId.value : '1');
      return true;
    } catch (error) {
      console.warn('[bookmarks] remove folder failed:', error);
      return false;
    }
  }

  async function moveBookmark(id: string, parentId: string | undefined, index: number): Promise<boolean> {
    if (!hasBookmarksApi()) return false;
    try {
      await chrome.bookmarks.move(id, { parentId, index });
      await refresh();
      return true;
    } catch (error) {
      console.warn('[bookmarks] move failed:', error);
      await refresh();
      return false;
    }
  }

  async function openAllBookmarks(folderId: string): Promise<number> {
    const node = findInTree(folderId);
    if (!node) return 0;
    const urls = filterSafeUrls(collectBookmarkUrls(node));
    if (urls.length === 0) return 0;
    await sendMessage({
      action: 'openMultipleTabsAndGroup',
      urls,
      groupName: getDefaultTitle(node.id, node.title) || 'TabMarkBookmarkX',
    });
    return urls.length;
  }

  return {
    tree,
    currentFolderId,
    currentFolder,
    children,
    breadcrumbs,
    defaultFolders,
    defaultBookmarkId,
    loading,
    folderTree,
    currentFolderTitle,
    currentPathIds,
    init,
    loadTree,
    refresh,
    openFolder,
    toggleDefaultFolder,
    setDefaultBookmark,
    updateBookmark,
    renameFolder,
    removeBookmark,
    removeFolder,
    moveBookmark,
    openAllBookmarks,
  };
});
