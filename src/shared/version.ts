// 应用版本单一来源：优先读取扩展 manifest，非扩展上下文回退到常量。
// 升版时只需改 manifest.json / package.json，无需散落修改各处硬编码。
export const FALLBACK_VERSION = '1.249';

export function getAppVersion(): string {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime?.getManifest) {
      return chrome.runtime.getManifest().version || FALLBACK_VERSION;
    }
  } catch {
    // ignore
  }
  return FALLBACK_VERSION;
}