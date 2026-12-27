import { defineStore } from 'pinia';
import { ref } from 'vue';
import { MAX_QUICK_LINKS } from '@/shared/constants';
import { createFaviconUrl, loadEnabledEngines } from '@/shared/search-engines';
import { getSync, setSync } from '@/shared/storage';
import type { FixedShortcut, QuickLinkItem } from '@/shared/types';
import { getDomain, isInternalUrl } from '@/utils/bookmarks';

interface DomainStat {
  domain: string;
  url: string;
  title: string;
  count: number;
  lastVisit: number;
}

function isMainPageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.pathname === '/' || parsed.pathname === '';
  } catch {
    return false;
  }
}

function getSiteName(title: string, url: string): string {
  const cleanTitle = title.trim();
  if (cleanTitle) {
    return cleanTitle.split(/[-|_·]/)[0]?.trim().slice(0, 24) || cleanTitle.slice(0, 24);
  }
  return getDomain(url);
}

export const useQuickLinksStore = defineStore('quickLinks', () => {
  const items = ref<QuickLinkItem[]>([]);
  const fixedShortcuts = ref<FixedShortcut[]>([]);
  const blacklist = ref<string[]>([]);
  const loading = ref(false);

  async function refresh(): Promise<void> {
    loading.value = true;
    try {
      const fixedData = await getSync('fixedShortcuts');
      const blacklistData = await getSync('blacklist');
      fixedShortcuts.value = Array.isArray(fixedData) ? fixedData : [];
      blacklist.value = Array.isArray(blacklistData) ? blacklistData : [];

      const blocked = new Set<string>(blacklist.value);
      for (const engine of loadEnabledEngines()) {
        try {
          blocked.add(new URL(engine.url.replace('%s', '')).hostname.replace(/^www\./, ''));
        } catch {
          // ignore invalid engine urls
        }
      }

      const fixedItems: QuickLinkItem[] = fixedShortcuts.value
        .filter((item) => item && item.url)
        .map((item) => ({
          url: item.url,
          name: item.name || getSiteName(item.name, item.url),
          icon: createFaviconUrl(item.url),
          domain: getDomain(item.url),
          isFixed: true,
          fixedId: item.id,
        }));

      let historyStats: DomainStat[] = [];
      if (typeof chrome !== 'undefined' && chrome.history?.search) {
        try {
          const startTime = Date.now() - 30 * 24 * 60 * 60 * 1000;
          const history = await chrome.history.search({ text: '', startTime, maxResults: 1000 });
          const map = new Map<string, DomainStat>();
          for (const entry of history) {
            if (!entry.url || isInternalUrl(entry.url)) continue;
            const domain = getDomain(entry.url);
            if (!domain || blocked.has(domain)) continue;
            // visitCount 是访问次数而非时间戳，不能用作 lastVisit 回退
            const lastVisit = entry.lastVisitTime ?? 0;
            const existing = map.get(domain);
            if (!existing) {
              map.set(domain, {
                domain,
                url: entry.url,
                title: getSiteName(entry.title ?? '', entry.url),
                count: entry.visitCount ?? 1,
                lastVisit,
              });
              continue;
            }
            existing.count += entry.visitCount ?? 1;
            const isNewer = lastVisit > existing.lastVisit;
            if (isNewer) {
              existing.lastVisit = lastVisit;
              existing.title = getSiteName(entry.title ?? '', entry.url);
              if (isMainPageUrl(entry.url) || !isMainPageUrl(existing.url)) existing.url = entry.url;
            } else if (isMainPageUrl(entry.url) && !isMainPageUrl(existing.url)) {
              existing.url = entry.url;
            }
          }
          historyStats = [...map.values()].sort((a, b) => {
            const score = (item: DomainStat): number => {
              const days = Math.max(0, (Date.now() - item.lastVisit) / (24 * 60 * 60 * 1000));
              return Math.exp(-days / 7) * 0.45 + Math.log(item.count + 1) * 0.55;
            };
            return score(b) - score(a);
          });
        } catch (error) {
          console.warn('[quickLinks] history unavailable:', error);
        }
      }

      const historyItems: QuickLinkItem[] = historyStats.map((stat) => ({
        url: stat.url,
        name: stat.title || stat.domain,
        icon: createFaviconUrl(stat.url),
        domain: stat.domain,
      }));

      const combined: QuickLinkItem[] = [];
      const seenDomains = new Set<string>();
      for (const item of [...fixedItems, ...historyItems]) {
        if (seenDomains.has(item.domain)) continue;
        seenDomains.add(item.domain);
        combined.push(item);
        if (combined.length >= MAX_QUICK_LINKS) break;
      }
      items.value = combined;
    } finally {
      loading.value = false;
    }
  }

  async function updateFixedShortcut(id: string, changes: { name: string; url: string }): Promise<void> {
    const next = fixedShortcuts.value.map((item) => (item.id === id ? { ...item, ...changes } : item));
    fixedShortcuts.value = next;
    await setSync({ fixedShortcuts: next });
    await refresh();
  }

  async function addToBlacklist(domain: string): Promise<void> {
    if (!domain || blacklist.value.includes(domain)) return;
    const next = [...blacklist.value, domain];
    blacklist.value = next;
    await setSync({ blacklist: next });
  }

  async function removeQuickLink(item: QuickLinkItem): Promise<void> {
    if (item.isFixed && item.fixedId) {
      const next = fixedShortcuts.value.filter((entry) => entry.id !== item.fixedId);
      fixedShortcuts.value = next;
      await setSync({ fixedShortcuts: next });
    } else {
      await addToBlacklist(item.domain);
    }
    await refresh();
  }

  function getFixedShortcut(id: string): FixedShortcut | undefined {
    return fixedShortcuts.value.find((item) => item.id === id);
  }

  return {
    items,
    fixedShortcuts,
    blacklist,
    loading,
    refresh,
    updateFixedShortcut,
    removeQuickLink,
    addToBlacklist,
    getFixedShortcut,
  };
});
