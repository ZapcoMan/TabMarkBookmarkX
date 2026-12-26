import { describe, expect, it } from 'vitest';
import { SYNC_DEFAULTS, SYNC_KEYS } from '@/shared/constants';
import { getSync, getSyncAll, readLocalStorage, readLocalStorageString } from '@/shared/storage';
import { t } from '@/shared/i18n';

describe('storage compatibility', () => {
  it('keeps all legacy sync keys and defaults', () => {
    expect(SYNC_KEYS).toContain('openInNewTab');
    expect(SYNC_KEYS).toContain('sidepanelOpenInNewTab');
    expect(SYNC_KEYS).toContain('sidepanelOpenInSidepanel');
    expect(SYNC_KEYS).toContain('enableFloatingBall');
    expect(SYNC_KEYS).toContain('bookmarkWidth');
    expect(SYNC_DEFAULTS.bookmarkWidth).toBe(190);
    expect(SYNC_DEFAULTS.bookmarkCardHeight).toBe(48);
    expect(SYNC_DEFAULTS.bookmarkContainerWidth).toBe(85);
    expect(SYNC_KEYS).toContain('searchBoxWidth');
    expect(SYNC_DEFAULTS.searchBoxWidth).toBe(580);
    expect(SYNC_DEFAULTS.openInNewTab).toBe(true);
    expect(SYNC_DEFAULTS.sidepanelOpenInSidepanel).toBe(false);
    expect(SYNC_KEYS).toContain('enableCustomWelcomeMessage');
    expect(SYNC_KEYS).toContain('customWelcomeMessage');
    expect(SYNC_KEYS).toContain('welcomeUserName');
    expect(SYNC_DEFAULTS.enableCustomWelcomeMessage).toBe(false);
    expect(SYNC_DEFAULTS.customWelcomeMessage).toBe('');
    expect(SYNC_DEFAULTS.welcomeUserName).toBe('');
  });

  it('returns defaults outside chrome extension context', async () => {
    const all = await getSyncAll();
    expect(all.openInNewTab).toBe(true);
    expect(await getSync('showFooter')).toBe(true);
    expect(readLocalStorage('missing-key', 'fallback')).toBe('fallback');
    expect(readLocalStorageString('missing-key', 'fallback')).toBe('fallback');
  });

  it('falls back to the message key outside chrome.i18n', () => {
    expect(t('someKey', 'fallback')).toBe('fallback');
    expect(t('someKey')).toBe('someKey');
  });
});
