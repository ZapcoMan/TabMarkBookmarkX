import { describe, expect, it } from 'vitest';
import {
  buildBookmarkIndex,
  collectBookmarkUrls,
  findNodeById,
  flattenBookmarks,
  getBookmarkTitle,
  getDomain,
  isInternalUrl,
  normalizeUrl,
  sortByIndex,
  toBookmarkNode,
} from '@/utils/bookmarks';
import type { BookmarkNode } from '@/shared/types';

const tree: BookmarkNode = {
  id: '0',
  title: '',
  children: [
    {
      id: '1',
      parentId: '0',
      title: 'Bookmarks Bar',
      children: [
        { id: '10', parentId: '1', index: 1, title: 'B', url: 'https://b.example.com/path' },
        {
          id: '11',
          parentId: '1',
          index: 0,
          title: 'Folder',
          children: [{ id: '12', parentId: '11', title: 'A', url: 'https://a.example.com/' }],
        },
      ],
    },
  ],
};

describe('bookmark utils', () => {
  it('flattens bookmarks and collects folder urls', () => {
    const flat = flattenBookmarks([tree]);
    expect(flat.map((item) => item.id)).toEqual(['10', '12']);
    expect(collectBookmarkUrls(tree)).toEqual(['https://b.example.com/path', 'https://a.example.com/']);
  });

  it('finds nodes, sorts by index and extracts domain', () => {
    expect(findNodeById([tree], '11')?.title).toBe('Folder');
    const bar = tree.children?.[0];
    expect(sortByIndex(bar?.children ?? []).map((item) => item.id)).toEqual(['11', '10']);
    expect(getDomain('https://www.github.com/foo')).toBe('github.com');
    expect(getDomain('not a url')).toBe('not a url');
  });

  it('converts chrome bookmark nodes and builds a flat id index', () => {
    const chromeTree: chrome.bookmarks.BookmarkTreeNode = {
      id: '0',
      title: '',
      syncing: false,
      children: [
        {
          id: '1',
          title: 'Bookmarks Bar',
          syncing: false,
          children: [
            { id: '10', parentId: '1', index: 0, title: 'A', url: 'https://a.example.com/', syncing: false },
            {
              id: '11',
              parentId: '1',
              index: 1,
              title: 'Folder',
              syncing: false,
              children: [
                { id: '12', parentId: '11', index: 0, title: 'B', url: 'https://b.example.com/', syncing: false },
              ],
            },
          ],
        },
      ],
    };
    const converted = toBookmarkNode(chromeTree);
    expect(converted.children?.[0]?.children?.[1]?.title).toBe('Folder');
    const index = buildBookmarkIndex([converted]);
    expect(index.size).toBe(5); // 根节点 + 书签栏 + 两个书签 + 子文件夹
    expect(index.get('12')?.url).toBe('https://b.example.com/');
    expect(index.get('99')).toBeUndefined();
  });

  it('normalizes urls and detects internal schemes', () => {
    expect(normalizeUrl('example.com')).toBe('https://example.com');
    expect(normalizeUrl('https://example.com')).toBe('https://example.com');
    expect(normalizeUrl('javascript:alert(1)')).toBe('');
    expect(normalizeUrl('data:text/html,<script>')).toBe('');
    expect(isInternalUrl('chrome://history')).toBe(true);
    expect(isInternalUrl('chrome-extension://abc/page.html')).toBe(true);
    expect(isInternalUrl('https://example.com')).toBe(false);
    expect(getBookmarkTitle('', 'https://www.example.com/a')).toBe('example.com');
  });
});
