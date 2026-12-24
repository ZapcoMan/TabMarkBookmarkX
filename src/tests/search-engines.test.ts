import { describe, expect, it } from 'vitest';
import {
  ALL_ENGINES,
  ENGINE_CATEGORIES,
  buildCompareUrls,
  findEngineByInput,
  getDefaultEngine,
  getSearchUrl,
  loadEnabledEngines,
} from '@/shared/search-engines';

describe('search engines', () => {
  it('contains the 21 legacy engines and category mapping', () => {
    expect(ALL_ENGINES).toHaveLength(21);
    expect(ALL_ENGINES[0].name).toBe('google');
    expect(ENGINE_CATEGORIES.ai).toContain('kimi');
    expect(ENGINE_CATEGORIES.search).toContain('duckduckgo');
    expect(ENGINE_CATEGORIES.social).toContain('github');
    // 旧版分类表包含 claude，但 ALL_ENGINES 中并无该引擎（保持兼容并在渲染时自动跳过）
    expect(ENGINE_CATEGORIES.ai).toContain('claude');
    expect(ALL_ENGINES.some((engine) => engine.name === 'claude')).toBe(false);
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
