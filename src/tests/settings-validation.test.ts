import { describe, expect, it } from 'vitest';
import { sanitizeSyncSettings } from '@/shared/settings-validation';

describe('settings-validation', () => {
  it('returns empty object for unknown keys only', () => {
    expect(sanitizeSyncSettings({})).toEqual({});
    expect(sanitizeSyncSettings({ unknownKey: true })).toEqual({});
  });

  it('drops values whose type does not match the defaults', () => {
    const clean = sanitizeSyncSettings({
      openInNewTab: 'yes',
      enableFloatingBall: false,
      bookmarkWidth: '220',
      welcomeUserName: 123,
    });
    expect(clean).toEqual({ enableFloatingBall: false });
  });

  it('clamps numeric settings to the slider ranges and rejects non-finite values', () => {
    const clean = sanitizeSyncSettings({
      bookmarkWidth: 9999,
      bookmarkCardHeight: 10,
      bookmarkContainerWidth: 120,
      searchBoxWidth: Number.NaN,
    });
    expect(clean).toEqual({
      bookmarkWidth: 300,
      bookmarkCardHeight: 36,
      bookmarkContainerWidth: 100,
    });
  });

  it('keeps valid strings and filters array items by shape', () => {
    const clean = sanitizeSyncSettings({
      customWelcomeMessage: 'hello',
      blacklist: ['https://blocked.com', 42, null],
      fixedShortcuts: [
        { id: 'a', name: 'A', url: 'https://a.com' },
        { id: 'b', name: 1, url: 'https://b.com' },
      ],
    });
    expect(clean).toEqual({
      customWelcomeMessage: 'hello',
      blacklist: ['https://blocked.com'],
      fixedShortcuts: [{ id: 'a', name: 'A', url: 'https://a.com' }],
    });
  });

  it('validates defaultFolders shape and drops malformed items', () => {
    const clean = sanitizeSyncSettings({
      defaultFolders: {
        items: [
          { id: '1', name: 'Bookmarks Bar', order: 0 },
          { id: '2', name: 'Other', order: '1' },
        ],
        lastUpdated: Date.now(),
      },
    });
    expect(clean.defaultFolders).toEqual({
      items: [{ id: '1', name: 'Bookmarks Bar', order: 0 }],
    });
    expect(sanitizeSyncSettings({ defaultFolders: 'bad' })).toEqual({});
    expect(sanitizeSyncSettings({ defaultFolders: { items: 'bad' } })).toEqual({});
  });
});
