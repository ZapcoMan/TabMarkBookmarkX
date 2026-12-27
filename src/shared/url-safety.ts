/**
 * URL 安全校验：扩展特权上下文（newtab / sidepanel / background）的统一协议白名单。
 * 拒绝 javascript: / data: / vbscript: / blob: 等可在扩展权限下执行代码或注入内容的协议。
 */

/** 允许通过 tabs.create / window.open / location.href 打开的协议 */
const NAVIGABLE_PROTOCOLS = new Set([
  'http:',
  'https:',
  'chrome:',
  'chrome-extension:',
  'chrome-search:',
  'edge:',
  'about:',
  'brave:',
  'file:',
]);

/** 允许嵌入 iframe 的协议（仅普通网页，内部页与 file: 不允许嵌入） */
const EMBEDDABLE_PROTOCOLS = new Set(['http:', 'https:']);

function parseProtocol(url: string): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    // WHATWG URL 解析会剥离首尾控制字符与内嵌 tab/换行，
    // 可防住 "jav\tascript:" / " javascript:" 一类绕过。
    return new URL(trimmed).protocol.toLowerCase();
  } catch {
    return null;
  }
}

/** 是否允许在扩展中导航/打开该 URL */
export function isSafeNavigationUrl(url: string): boolean {
  const protocol = parseProtocol(url);
  return protocol !== null && NAVIGABLE_PROTOCOLS.has(protocol);
}

/** 是否允许作为 iframe src 嵌入（仅 http/https） */
export function isEmbeddableUrl(url: string): boolean {
  const protocol = parseProtocol(url);
  return protocol !== null && EMBEDDABLE_PROTOCOLS.has(protocol);
}

/** 过滤出可安全打开的 URL 列表（保持顺序） */
export function filterSafeUrls(urls: string[]): string[] {
  return urls.filter((url) => isSafeNavigationUrl(url));
}

/**
 * 为可嵌入的 http/https 页面追加 sidepanel_view=true 标记（幂等）。
 * 非 http/https 或不合法 URL 原样返回，供 useOpenUrl / background / content 三处共用。
 */
export function appendSidePanelView(url: string): string {
  if (!isEmbeddableUrl(url)) return url;
  try {
    const parsed = new URL(url);
    if (parsed.searchParams.get('sidepanel_view') === 'true') return url;
    parsed.searchParams.set('sidepanel_view', 'true');
    return parsed.toString();
  } catch {
    return url;
  }
}