import { describe, expect, it } from 'vitest';
import {
  ALL_ENGINES,
  ENGINE_CATEGORIES,
  buildCompareUrls,
  findEngineByInput,
  getDefaultEngine,
  getSearchUrl,
  isSafeEngineTemplate,
  loadEnabledEngines,
} from '@/shared/search-engines';

describe('search engines', () => {
  it('contains the 21 legacy engines and category mapping', () => {
    expect(ALL_ENGINES).toHaveLength(21);
    expect(ALL_ENGINES[0].name).toBe('google');
    expect(ENGINE_CATEGORIES.ai).toContain('kimi');
    expect(ENGINE_CATEGORIES.search).toContain('duckduckgo');
    expect(ENGINE_CATEGORIES.social).toContain('github');
    // claude 既不在引擎表也不在分类表（已清理的死代码）
    expect(ENGINE_CATEGORIES.ai).not.toContain('claude');
    expect(ALL_ENGINES.some((engine) => engine.name === 'claude')).toBe(false);
    // 分类表中的每个引擎都真实存在
    for (const names of Object.values(ENGINE_CATEGORIES)) {
      for (const name of names) {
        expect(ALL_ENGINES.some((engine) => engine.name === name)).toBe(true);
      }
    }
  });

  it('keeps AI engine URLs consistent with content script targets', () => {
    const chatgpt = ALL_ENGINES.find((engine) => engine.name === 'chatgpt');
    const doubao = ALL_ENGINES.find((engine) => engine.name === 'doubao');
    expect(chatgpt?.url).toBe('https://chatgpt.com/?q=');
    expect(doubao?.url).toBe('https://www.doubao.com/chat/?q=');
  });

  it('validates custom engine templates only allow http/https with %s', () => {
    expect(isSafeEngineTemplate('https://example.com/search?q=%s')).toBe(true);
    expect(isSafeEngineTemplate('http://example.com/?q=%s')).toBe(true);
    expect(isSafeEngineTemplate('javascript:alert(1)//%s')).toBe(false);
    expect(isSafeEngineTemplate('data:text/html,%s')).toBe(false);
    expect(isSafeEngineTemplate('https://example.com/no-placeholder')).toBe(false);
  });

  it('builds encoded search urls without double encoding', () => {
    const google = ALL_ENGINES[0];
    expect(getSearchUrl(google, '中文 搜索')).toBe(
      `https://www.google.com/search?q=${encodeURIComponent('中文 搜索')}`,
    );
    const custom = {
      ...google,
      name: 'custom',
      url: 'https://example.com/search?q=%s',
    };
    expect(getSearchUrl(custom, 'a b')).toBe('https://example.com/search?q=a%20b');
  });

  it('falls back to default enabled engines and default engine when storage is empty', () => {
    const enabled = loadEnabledEngines();
    expect(enabled.length).toBe(8);
    expect(enabled[0].name).toBe('google');
    expect(getDefaultEngine().name).toBe('google');
    expect(findEngineByInput('ChatGPT')?.name).toBe('chatgpt');
    expect(buildCompareUrls('hello').length).toBeGreaterThan(0);
  });
});
