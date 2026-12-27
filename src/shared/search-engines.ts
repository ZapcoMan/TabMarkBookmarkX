import { readLocalStorage, readLocalStorageString } from './storage';
import type { CustomEngine, EngineCategory, SearchEngine } from './types';

export const ALL_ENGINES: SearchEngine[] = [
  { name: 'google', labelKey: 'googleLabel', label: 'Google', url: 'https://www.google.com/search?q=', icon: '/images/google-logo.svg', category: 'search', aliases: ['谷歌'] },
  { name: 'bing', labelKey: 'bingLabel', label: 'Bing', url: 'https://www.bing.com/search?q=', icon: '/images/bing-logo.png', category: 'search' },
  { name: 'baidu', labelKey: 'baiduLabel', label: '百度', url: 'https://www.baidu.com/s?wd=', icon: '/images/baidu-logo.svg', category: 'search', aliases: ['百度'] },
  { name: 'kimi', labelKey: 'kimiLabel', label: 'Kimi', url: 'https://kimi.moonshot.cn/?q=', icon: '/images/kimi-logo.svg', category: 'ai', aliases: ['Kimi'] },
  { name: 'doubao', labelKey: 'doubaoLabel', label: '豆包', url: 'https://www.doubao.com/chat/?q=', icon: '/images/doubao-logo.png', category: 'ai', aliases: ['豆包'] },
  { name: 'chatgpt', labelKey: 'chatgptLabel', label: 'ChatGPT', url: 'https://chatgpt.com/?q=', icon: '/images/chatgpt-logo.svg', category: 'ai', aliases: ['ChatGPT'] },
  { name: 'felo', labelKey: 'feloLabel', label: 'Felo', url: 'https://felo.ai/search?q=', icon: '/images/felo-logo.svg', category: 'ai', aliases: ['Felo'] },
  { name: 'metaso', labelKey: 'metasoLabel', label: '秘塔', url: 'https://metaso.cn/?q=', icon: '/images/metaso-logo.png', category: 'ai', aliases: ['Metaso'] },
  { name: 'perplexity', labelKey: 'perplexityLabel', label: 'Perplexity', url: 'https://www.perplexity.ai/?q=', icon: '/images/perplexity-logo.svg', category: 'ai', aliases: ['Perplexity'] },
  { name: 'semanticscholar', labelKey: 'semanticscholarLabel', label: 'Semantic Scholar', url: 'https://www.semanticscholar.org/search?q=', icon: '/images/semanticscholar-logo.png', category: 'ai', aliases: ['Semantic Scholar'] },
  { name: 'deepseek', labelKey: 'deepseekLabel', label: 'DeepSeek', url: 'https://chat.deepseek.com/?q=', icon: '/images/deepseek-logo.svg', category: 'ai', aliases: ['DeepSeek'] },
  { name: 'grok', labelKey: 'grokLabel', label: 'Grok', url: 'https://grok.com/?q=', icon: '/images/grok-logo.svg', category: 'ai', aliases: ['Grok'] },
  { name: 'yahoo', labelKey: 'yahooLabel', label: 'Yahoo', url: 'https://search.yahoo.com/search?p=', icon: '/images/yahoo-logo.svg', category: 'search', aliases: ['雅虎'] },
  { name: 'duckduckgo', labelKey: 'duckduckgoLabel', label: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=', icon: '/images/duckduckgo-logo.svg', category: 'search', aliases: ['DuckDuckGo'] },
  { name: 'yandex', labelKey: 'yandexLabel', label: 'Yandex', url: 'https://yandex.com/search/?text=', icon: '/images/yandex-logo.svg', category: 'search', aliases: ['Yandex'] },
  { name: 'xiaohongshu', labelKey: 'xiaohongshuLabel', label: '小红书', url: 'https://www.xiaohongshu.com/search_result?keyword=', icon: '/images/xiaohongshu-logo.svg', category: 'social', aliases: ['小红书'] },
  { name: 'jike', labelKey: 'jikeLabel', label: '即刻', url: 'https://web.okjike.com/search?keyword=', icon: '/images/jike-logo.svg', category: 'social', aliases: ['即刻'] },
  { name: 'zhihu', labelKey: 'zhihuLabel', label: '知乎', url: 'https://www.zhihu.com/search?q=', icon: '/images/zhihu-logo.svg', category: 'social', aliases: ['知乎'] },
  { name: 'douban', labelKey: 'doubanLabel', label: '豆瓣', url: 'https://www.douban.com/search?q=', icon: '/images/douban-logo.svg', category: 'social', aliases: ['豆瓣'] },
  { name: 'bilibili', labelKey: 'bilibiliLabel', label: 'Bilibili', url: 'https://search.bilibili.com/all?keyword=', icon: '/images/bilibili-logo.svg', category: 'social', aliases: ['Bilibili', '哔哩哔哩'] },
  { name: 'github', labelKey: 'githubLabel', label: 'GitHub', url: 'https://github.com/search?q=', icon: '/images/github-logo.svg', category: 'social', aliases: ['GitHub'] },
];

export const ENGINE_CATEGORIES: Record<EngineCategory, string[]> = {
  ai: ['kimi', 'doubao', 'chatgpt', 'perplexity', 'felo', 'metaso', 'semanticscholar', 'deepseek', 'grok'],
  search: ['google', 'bing', 'baidu', 'duckduckgo', 'yahoo', 'yandex'],
  social: ['xiaohongshu', 'jike', 'zhihu', 'douban', 'bilibili', 'github'],
};

export function getSearchUrl(engine: SearchEngine, query: string): string {
  const encoded = encodeURIComponent(query.trim());
  if (engine.url.includes('%s')) return engine.url.replace('%s', encoded);
  return engine.url + encoded;
}

export function isSafeEngineTemplate(url: string): boolean {
  if (typeof url !== 'string' || !url.includes('%s')) return false;
  try {
    const protocol = new URL(url.replace(/%s/g, 'query')).protocol.toLowerCase();
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

export function loadCustomEngines(): CustomEngine[] {
  const engines = readLocalStorage<CustomEngine[]>('customSearchEngines', []);
  return Array.isArray(engines)
    ? engines.filter((e) => e && typeof e.url === 'string' && isSafeEngineTemplate(e.url))
    : [];
}

export function saveCustomEngines(engines: CustomEngine[]): void {
  try {
    localStorage.setItem('customSearchEngines', JSON.stringify(engines));
  } catch {
    // ignore storage quota errors
  }
}

export function loadEnabledEngines(): SearchEngine[] {
  const all = [...ALL_ENGINES, ...loadCustomEngines()];
  const saved = readLocalStorage<Partial<SearchEngine>[]>('enabledSearchEngines', null as unknown as Partial<SearchEngine>[]);
  if (!Array.isArray(saved) || saved.length === 0) return ALL_ENGINES.slice(0, 8);
  const byName = new Map(all.map((engine) => [engine.name, engine]));
  const enabled: SearchEngine[] = [];
  for (const item of saved) {
    if (!item?.name) continue;
    const matched = byName.get(item.name);
    if (matched && !enabled.some((e) => e.name === matched.name)) enabled.push(matched);
  }
  return enabled.length > 0 ? enabled : ALL_ENGINES.slice(0, 8);
}

export function saveEnabledEngines(engines: SearchEngine[]): void {
  try {
    localStorage.setItem('enabledSearchEngines', JSON.stringify(engines));
  } catch {
    // ignore
  }
}

export function normalizeEngineName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '');
}

export function getDefaultEngine(): SearchEngine {
  const all = [...ALL_ENGINES, ...loadCustomEngines()];
  const selected = readLocalStorageString('selectedSearchEngine', 'google').trim();
  const normalized = normalizeEngineName(selected);
  return (
    all.find(
      (engine) =>
        engine.name === selected ||
        engine.name.toLowerCase() === normalized ||
        engine.label.toLowerCase() === normalized ||
        (engine.aliases ?? []).some((alias) => alias.toLowerCase() === normalized),
    ) ?? ALL_ENGINES[0]
  );
}

export function setDefaultEngine(name: string): void {
  try {
    localStorage.setItem('selectedSearchEngine', name);
  } catch {
    // ignore
  }
}

export function getEngineIconPath(engineName: string): string {
  const all = [...ALL_ENGINES, ...loadCustomEngines()];
  const engine = all.find((e) => e.name === engineName) ?? ALL_ENGINES[0];
  return engine.icon || '/images/placeholder-icon.svg';
}

export function getAllEngines(): SearchEngine[] {
  return [...ALL_ENGINES, ...loadCustomEngines()];
}

export function findEngineByInput(value: string): SearchEngine | undefined {
  return getAllEngines().find((engine) => engine.name === value || engine.label === value);
}

export function buildCompareUrls(query: string): string[] {
  return loadEnabledEngines().map((engine) => getSearchUrl(engine, query));
}

export function createFaviconUrl(url: string, size = 32): string {
  if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
    const base = chrome.runtime.getURL('/_favicon/');
    return `${base}?pageUrl=${encodeURIComponent(url)}&size=${size}`;
  }
  return '/images/placeholder-icon.svg';
}
