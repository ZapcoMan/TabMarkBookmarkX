import type { BookmarkNode } from '@/shared/types';
import { isSafeNavigationUrl } from '@/shared/url-safety';

/** 将 Chrome 书签树节点转换为内部纯数据节点（递归） */
export function toBookmarkNode(node: chrome.bookmarks.BookmarkTreeNode): BookmarkNode {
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

/** 构建 id -> 节点 的扁平索引，供 O(1) 查找与 O(depth) 路径回溯 */
export function buildBookmarkIndex(nodes: BookmarkNode[]): Map<string, BookmarkNode> {
  const index = new Map<string, BookmarkNode>();
  const walk = (list: BookmarkNode[]): void => {
    for (const node of list) {
      index.set(node.id, node);
      if (node.children?.length) walk(node.children);
    }
  };
  walk(nodes);
  return index;
}

export function flattenBookmarks(nodes: BookmarkNode[]): BookmarkNode[] {
  const out: BookmarkNode[] = [];
  const walk = (list: BookmarkNode[]): void => {
    for (const node of list) {
      if (node.url) out.push(node);
      if (node.children?.length) walk(node.children);
    }
  };
  walk(nodes);
  return out;
}

export function collectBookmarkUrls(node: BookmarkNode): string[] {
  const urls: string[] = [];
  const walk = (current: BookmarkNode): void => {
    if (current.url) urls.push(current.url);
    current.children?.forEach(walk);
  };
  walk(node);
  return urls;
}

export function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function isInternalUrl(url: string): boolean {
  return /^(chrome|chrome-extension|edge|about|brave):\/\//i.test(url);
}

export function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    // 已带协议时仅保留安全协议，拒绝 javascript:/data: 等
    return isSafeNavigationUrl(trimmed) ? trimmed : '';
  }
  return `https://${trimmed}`;
}

export function findNodeById(nodes: BookmarkNode[], id: string): BookmarkNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children?.length) {
      const found = findNodeById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

export function sortByIndex(nodes: BookmarkNode[]): BookmarkNode[] {
  return [...nodes].sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
}

export function getFolderTree(root: BookmarkNode | undefined): BookmarkNode[] {
  if (!root) return [];
  const container = root.children?.find((child) => !child.url && child.id === '1') ?? root;
  return (container.children ?? []).filter((node) => !node.url);
}

export function getBookmarkTitle(title: string, url: string): string {
  return title.trim() || getDomain(url) || url;
}
