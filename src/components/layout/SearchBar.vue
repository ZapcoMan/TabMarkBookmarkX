<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import IconSvg from '@/components/common/IconSvg.vue';
import { SYNC_DEFAULTS } from '@/shared/constants';
import { t } from '@/shared/i18n';
import { sendMessage } from '@/shared/messaging';
import { createFaviconUrl, getSearchUrl } from '@/shared/search-engines';
import type { SearchEngine } from '@/shared/types';
import { filterSafeUrls, isSafeNavigationUrl } from '@/shared/url-safety';
import { useSearchStore } from '@/stores/search';
import { useSettingsStore } from '@/stores/settings';
import { useUiStore } from '@/stores/ui';

interface SuggestionItem {
  type: 'history' | 'bookmark';
  title: string;
  url: string;
  icon: string;
}

const searchStore = useSearchStore();
const settingsStore = useSettingsStore();
const ui = useUiStore();

const formRef = ref<HTMLFormElement | null>(null);
const inputRef = ref<HTMLTextAreaElement | null>(null);
const query = ref('');
const focused = ref(false);
const showWrapper = ref(false);
const dropdownOpen = ref(false);
const suggestions = ref<SuggestionItem[]>([]);
const activeIndex = ref(-1);
const loadingSuggestions = ref(false);
const iconFailed = ref(false);

let debounceTimer: number | undefined;
let blurTimer: number | undefined;
let loadToken = 0;

const selectedEngine = computed(() => searchStore.selectedEngine);
const engines = computed(() => searchStore.enabledEngines);
const searchBoxWidth = computed(() => {
  const value = Number(settingsStore.settings.searchBoxWidth);
  return Number.isFinite(value) && value > 0 ? value : SYNC_DEFAULTS.searchBoxWidth;
});
const suggestionsEnabled = computed(
  () =>
    settingsStore.settings.showHistorySuggestions !== false ||
    settingsStore.settings.showBookmarkSuggestions !== false,
);
const suggestionsVisible = computed(
  () =>
    showWrapper.value &&
    suggestionsEnabled.value &&
    (loadingSuggestions.value || suggestions.value.length > 0),
);

const searchIcon = computed(() => {
  if (iconFailed.value) return '/images/placeholder-icon.svg';
  return selectedEngine.value.icon || '/images/placeholder-icon.svg';
});

watch(selectedEngine, () => {
  iconFailed.value = false;
});

function engineLabel(engine: SearchEngine): string {
  return engine.isCustom ? engine.label : t(engine.labelKey, engine.label) || engine.label;
}

function selectEngine(engine: SearchEngine): void {
  searchStore.setDefault(engine);
  dropdownOpen.value = false;
  inputRef.value?.focus();
}

function toggleDropdown(event: Event): void {
  event.stopPropagation();
  dropdownOpen.value = !dropdownOpen.value;
}

function openAddEngineDialog(): void {
  dropdownOpen.value = false;
  ui.searchEngineDialog.visible = true;
}

function openSearch(engine: SearchEngine, queryText: string, forceNewTab = false): void {
  const q = queryText.trim();
  if (!q) return;
  const url = getSearchUrl(engine, q);
  if (!isSafeNavigationUrl(url)) return;
  const shouldNewTab = forceNewTab || settingsStore.settings.openSearchInNewTab !== false;
  if (shouldNewTab) {
    window.open(url, '_blank', 'noopener');
  } else {
    window.location.href = url;
  }
}

function performSearch(): void {
  openSearch(selectedEngine.value, query.value);
  hideWrapper();
}

async function openCompareSearch(): Promise<void> {
  const q = query.value.trim();
  if (!q) return;
  const engineList = engines.value.length > 0 ? engines.value : searchStore.allEngines.slice(0, 8);
  const urls = filterSafeUrls(engineList.map((engine) => getSearchUrl(engine, q)));
  if (urls.length === 0) return;
  const response = await sendMessage<{ success?: boolean }>({
    action: 'openMultipleTabsAndGroup',
    urls,
    groupName: q.slice(0, 60),
  });
  if (!response?.success) {
    urls.forEach((url) => window.open(url, '_blank', 'noopener'));
  }
  hideWrapper();
}

async function loadSuggestions(q: string): Promise<void> {
  if (!suggestionsEnabled.value) {
    suggestions.value = [];
    loadingSuggestions.value = false;
    activeIndex.value = -1;
    return;
  }
  const token = ++loadToken;
  loadingSuggestions.value = true;
  const results: SuggestionItem[] = [];
  const showHistory = settingsStore.settings.showHistorySuggestions !== false;
  const showBookmarks = settingsStore.settings.showBookmarkSuggestions !== false;
  try {
    if (showHistory && typeof chrome !== 'undefined' && chrome.history?.search) {
      try {
        const items = await chrome.history.search({
          text: q,
          startTime: Date.now() - 30 * 24 * 60 * 60 * 1000,
          maxResults: q ? 20 : 10,
        });
        for (const item of items) {
          if (!item.url) continue;
          results.push({
            type: 'history',
            title: item.title?.trim() || item.url,
            url: item.url,
            icon: createFaviconUrl(item.url, 32),
          });
        }
      } catch {
        // ignore history errors
      }
    }
    if (showBookmarks && typeof chrome !== 'undefined' && chrome.bookmarks) {
      try {
        const nodes = q
          ? (await chrome.bookmarks.search(q)).slice(0, 50)
          : await chrome.bookmarks.getRecent(10);
        for (const node of nodes) {
          if (!node.url) continue;
          results.push({
            type: 'bookmark',
            title: node.title?.trim() || node.url,
            url: node.url,
            icon: createFaviconUrl(node.url, 32),
          });
        }
      } catch {
        // ignore bookmark errors
      }
    }
  } finally {
    if (token !== loadToken) return;
    if (!suggestionsEnabled.value) {
      suggestions.value = [];
      loadingSuggestions.value = false;
      activeIndex.value = -1;
      return;
    }
    const seen = new Set<string>();
    suggestions.value = results
      .filter((item) => {
        if (!item.url || seen.has(item.url) || !isSafeNavigationUrl(item.url)) return false;
        seen.add(item.url);
        return true;
      })
      .slice(0, Math.max(6, q ? 20 : 12));
    activeIndex.value = -1;
    loadingSuggestions.value = false;
  }
}

function handleInput(): void {
  showWrapper.value = true;
  activeIndex.value = -1;
  if (!suggestionsEnabled.value) {
    suggestions.value = [];
    loadingSuggestions.value = false;
    return;
  }
  loadingSuggestions.value = true;
  if (debounceTimer) window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => {
    void loadSuggestions(query.value.trim());
  }, 250);
}

watch(suggestionsEnabled, (enabled) => {
  if (!enabled) {
    suggestions.value = [];
    loadingSuggestions.value = false;
    activeIndex.value = -1;
    return;
  }
  if (focused.value) {
    void loadSuggestions(query.value.trim());
  }
});

function onFocus(): void {
  if (blurTimer) window.clearTimeout(blurTimer);
  focused.value = true;
  showWrapper.value = true;
  void loadSuggestions(query.value.trim());
}

function onBlur(): void {
  focused.value = false;
  if (blurTimer) window.clearTimeout(blurTimer);
  blurTimer = window.setTimeout(() => {
    if (!focused.value) showWrapper.value = false;
  }, 150);
}

function hideWrapper(): void {
  showWrapper.value = false;
  dropdownOpen.value = false;
  activeIndex.value = -1;
}

function openSuggestion(item: SuggestionItem): void {
  if (!isSafeNavigationUrl(item.url)) return;
  if (settingsStore.settings.openSearchInNewTab !== false) {
    window.open(item.url, '_blank', 'noopener');
  } else {
    window.location.href = item.url;
  }
  hideWrapper();
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    if (suggestions.value.length === 0) return;
    event.preventDefault();
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    activeIndex.value = (activeIndex.value + delta + suggestions.value.length) % suggestions.value.length;
    return;
  }
  if (event.key === 'Enter') {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      void openCompareSearch();
      return;
    }
    event.preventDefault();
    if (activeIndex.value >= 0) {
      const item = suggestions.value[activeIndex.value];
      if (item) openSuggestion(item);
    } else {
      performSearch();
    }
    return;
  }
  if (event.key === 'Escape') {
    hideWrapper();
    inputRef.value?.blur();
  }
}

function onImageError(): void {
  iconFailed.value = true;
}

function onSuggestionImageError(event: Event): void {
  const img = event.target as HTMLImageElement;
  if (img.dataset.fallback) return;
  img.dataset.fallback = '1';
  img.src = '/images/placeholder-icon.svg';
}

function onDocumentClick(event: MouseEvent): void {
  const target = event.target as Node | null;
  if (formRef.value && target && !formRef.value.contains(target)) {
    dropdownOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick);
  if (debounceTimer) window.clearTimeout(debounceTimer);
  if (blurTimer) window.clearTimeout(blurTimer);
});
</script>

<template>
  <div class="search-container" :style="{ maxWidth: `${searchBoxWidth + 60}px` }">
    <form
      ref="formRef"
      class="search-form"
      id="search-form"
      autocomplete="off"
      :style="{ width: `${searchBoxWidth}px` }"
      @submit.prevent="performSearch"
    >
      <div style="position: relative; height: auto">
        <div class="search-icon-container" @click="toggleDropdown">
          <img
            id="search-engine-icon"
            class="search-engine-icon"
            :src="searchIcon"
            :alt="selectedEngine.label"
            @error="onImageError"
          />
          <span class="dropdown-indicator">▼</span>
        </div>
        <textarea
          ref="inputRef"
          v-model="query"
          class="search-input"
          rows="1"
          :placeholder="t('searchPlaceholder', '搜索或输入网址')"
          style="width: 100%; resize: none; padding-left: 40px"
          @input="handleInput"
          @focus="onFocus"
          @blur="onBlur"
          @keydown="handleKeydown"
        ></textarea>
        <div v-if="dropdownOpen" class="search-engine-dropdown" @click.stop>
          <div class="search-engine-options-container">
            <div
              v-for="engine in engines"
              :key="engine.name"
              class="search-engine-option"
              :data-engine="engine.name"
              @click="selectEngine(engine)"
            >
              <div class="search-engine-option-content">
                <img class="search-engine-option-icon" :src="engine.icon" :alt="engine.label" />
                <span class="search-engine-option-label">{{ engineLabel(engine) }}</span>
              </div>
            </div>
            <div class="search-engine-option add-engine-option" @click="openAddEngineDialog">
              <div class="search-engine-option-content">
                <IconSvg name="add_circle" />
                <span class="search-engine-option-label">{{ t('addSearchEngine', '添加搜索引擎') }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div
        class="search-suggestions-wrapper"
        :style="{
          display: suggestionsVisible ? 'block' : 'none',
          width: `${searchBoxWidth}px`,
          maxWidth: '100%',
        }"
      >
        <div id="line-container" class="line-container" style="display: none">
          <hr class="custom-hr" />
        </div>
        <ul id="search-suggestions" class="search-suggestions">
          <li
            v-for="(item, index) in suggestions"
            :key="`${item.type}-${item.url}`"
            :class="{ 'keyboard-selected': index === activeIndex }"
            :data-type="item.type"
            :data-url="item.url"
            @mousedown.prevent
            @click="openSuggestion(item)"
          >
            <span class="suggestion-icon">
              <img class="favicon" :src="item.icon" alt="" @error="onSuggestionImageError" />
            </span>
            <div class="suggestion-content">
              <span class="suggestion-text">{{ item.title }}</span>
              <span class="suggestion-dash">-</span>
              <span class="suggestion-url">{{ item.url }}</span>
            </div>
            <span class="suggestion-type">{{ item.type === 'bookmark' ? t('bookmarkSuggestion', '书签') : t('historySuggestion', '历史记录') }}</span>
          </li>
          <li v-if="loadingSuggestions" class="no-more-suggestions">{{ t('loading', '加载中...') }}</li>
        </ul>
      </div>
    </form>
  </div>
</template>
