export function t(key: string, fallback?: string): string {
  try {
    if (typeof chrome !== 'undefined' && chrome.i18n?.getMessage) {
      const message = chrome.i18n.getMessage(key);
      if (message) return message;
    }
  } catch {
    // ignore i18n failures outside extension context
  }
  return fallback ?? key;
}

export function applyI18nAttributes(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n;
    if (key) element.textContent = t(key, element.textContent ?? key);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((element) => {
    const key = element.dataset.i18nPlaceholder;
    if (key) element.setAttribute('placeholder', t(key, element.getAttribute('placeholder') ?? ''));
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((element) => {
    const key = element.dataset.i18nTitle;
    if (key) element.setAttribute('title', t(key, element.getAttribute('title') ?? ''));
  });
}

export function applyDocumentI18n(): void {
  applyI18nAttributes(document);
  const title = t('extName', 'TabMarkBookmarkX');
  if (title) document.title = title;
}
