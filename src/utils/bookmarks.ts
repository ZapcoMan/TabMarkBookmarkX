import type { BookmarkNode } from '@/shared/types';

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
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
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
