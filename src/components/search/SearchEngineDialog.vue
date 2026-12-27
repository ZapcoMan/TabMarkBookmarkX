<script setup lang="ts">
import { computed, reactive } from 'vue';
import { ALL_ENGINES, ENGINE_CATEGORIES } from '@/shared/search-engines';
import { t } from '@/shared/i18n';
import { useSearchStore } from '@/stores/search';
import { useUiStore } from '@/stores/ui';
import type { SearchEngine } from '@/shared/types';

const ui = useUiStore();
const searchStore = useSearchStore();

const categoryEngines = computed<Record<'ai' | 'search' | 'social', SearchEngine[]>>(() => {
  const byName = new Map(ALL_ENGINES.map((engine) => [engine.name, engine]));
  const pick = (names: string[]): SearchEngine[] =>
    names.map((name) => byName.get(name)).filter((engine): engine is SearchEngine => !!engine);
  return {
    ai: pick(ENGINE_CATEGORIES.ai),
    search: pick(ENGINE_CATEGORIES.search),
    social: pick(ENGINE_CATEGORIES.social),
  };
});

const form = reactive({ name: '', url: '', icon: '' });

function isEnabled(engine: SearchEngine): boolean {
  return searchStore.isEnabled(engine.name);
}

function onToggle(engine: SearchEngine, event: Event): void {
  const checked = (event.target as HTMLInputElement).checked;
  searchStore.toggleEngine(engine, checked);
}

function engineLabel(engine: SearchEngine): string {
  return engine.isCustom ? engine.label : t(engine.labelKey, engine.label) || engine.label;
}

function close(): void {
  ui.searchEngineDialog.visible = false;
}

function addCustomEngine(): void {
  const name = form.name.trim();
  const url = form.url.trim();
  if (!name) {
    ui.showToast(t('searchEngineNameRequired', '请输入搜索引擎名称'));
    return;
  }
  if (!url) {
    ui.showToast(t('searchEngineUrlRequired', '请输入搜索 URL'));
    return;
  }
  if (!url.includes('%s')) {
    ui.showToast(t('searchEngineUrlInvalid', '搜索 URL 必须包含 %s 占位符'));
    return;
  }
  // 协议白名单：把 %s 替换为普通词后解析，仅允许 http/https，
  // 阻断 javascript:alert(1)//%s 一类在扩展上下文执行的模板。
  let protocol = '';
  try {
    protocol = new URL(url.replace(/%s/g, 'query')).protocol.toLowerCase();
  } catch {
    protocol = '';
  }
  if (protocol !== 'http:' && protocol !== 'https:') {
    ui.showToast(t('searchEngineUrlProtocol', '搜索 URL 仅支持 http/https 协议'));
    return;
  }
  searchStore.addCustomEngine({ label: name, url, icon: form.icon.trim() });
  form.name = '';
  form.url = '';
  form.icon = '';
  ui.showToast(t('searchEngineAddSuccess', '自定义搜索引擎已添加'));
}

function confirmDeleteCustom(engine: SearchEngine): void {
  ui.askConfirm(
    t('confirmDeleteTitle', '确认删除'),
    t('searchEngineDeleteConfirm', `确定要删除自定义搜索引擎「${engine.label}」吗？`),
    () => {
      searchStore.removeCustomEngine(engine.name);
    },
  );
}
</script>

<template>
  <div v-if="ui.searchEngineDialog.visible" id="search-engines-dialog" class="modal" style="display: block" @click.self="close">
    <div class="modal-content">
      <span class="close-button settings-modal-close" @click="close">&times;</span>
      <h2 class="search-engines-title">{{ t('searchEnginesTitle', '搜索引擎') }}</h2>
      <div class="search-engines-container">
        <div class="search-engine-category">
          <h3 class="category-title">{{ t('aiSearchEnginesTitle', 'AI 搜索引擎') }}</h3>
          <div id="ai-search-engines" class="search-engine-grid">
            <label v-for="engine in categoryEngines.ai" :key="engine.name" class="search-engine-item">
              <span class="custom-checkbox">
                <input type="checkbox" :checked="isEnabled(engine)" @change="onToggle(engine, $event)" />
                <span class="checkmark"></span>
              </span>
              <span class="search-engine-info">
                <img class="search-engine-icon" :src="engine.icon" :alt="engine.label" />
                <span class="search-engine-name">{{ engineLabel(engine) }}</span>
              </span>
            </label>
          </div>
        </div>
        <div class="search-engine-category">
          <h3 class="category-title">{{ t('generalSearchEnginesTitle', '搜索引擎') }}</h3>
          <div id="search-engines" class="search-engine-grid">
            <label v-for="engine in categoryEngines.search" :key="engine.name" class="search-engine-item">
              <span class="custom-checkbox">
                <input type="checkbox" :checked="isEnabled(engine)" @change="onToggle(engine, $event)" />
                <span class="checkmark"></span>
              </span>
              <span class="search-engine-info">
                <img class="search-engine-icon" :src="engine.icon" :alt="engine.label" />
                <span class="search-engine-name">{{ engineLabel(engine) }}</span>
              </span>
            </label>
          </div>
        </div>
        <div class="search-engine-category">
          <h3 class="category-title">{{ t('socialSearchEnginesTitle', '社交媒体') }}</h3>
          <div id="social-media-engines" class="search-engine-grid">
            <label v-for="engine in categoryEngines.social" :key="engine.name" class="search-engine-item">
              <span class="custom-checkbox">
                <input type="checkbox" :checked="isEnabled(engine)" @change="onToggle(engine, $event)" />
                <span class="checkmark"></span>
              </span>
              <span class="search-engine-info">
                <img class="search-engine-icon" :src="engine.icon" :alt="engine.label" />
                <span class="search-engine-name">{{ engineLabel(engine) }}</span>
              </span>
            </label>
          </div>
        </div>
        <div class="search-engine-category">
          <h3 class="category-title">{{ t('customSearchEnginesTitle', '自定义搜索引擎') }}</h3>
          <div class="custom-engine-container">
            <div id="custom-engines" class="custom-engine-grid">
              <div v-for="engine in searchStore.customEngines" :key="engine.name" class="search-engine-item custom-engine-item">
                <span class="custom-checkbox">
                  <input type="checkbox" :checked="isEnabled(engine)" @change="onToggle(engine, $event)" />
                  <span class="checkmark"></span>
                </span>
                <span class="search-engine-info">
                  <img class="search-engine-icon" :src="engine.icon" :alt="engine.label" />
                  <span class="search-engine-name">{{ engine.label }}</span>
                </span>
                <button type="button" class="delete-custom-engine" :title="t('delete', '删除')" @click="confirmDeleteCustom(engine)">×</button>
              </div>
            </div>
            <div class="custom-engine-form">
              <div class="input-container">
                <input
                  id="custom-engine-name"
                  v-model="form.name"
                  type="text"
                  class="custom-input"
                  :placeholder="t('searchEngineNamePlaceholder', '搜索引擎名称')"
                />
              </div>
              <div class="input-container">
                <input
                  id="custom-engine-url"
                  v-model="form.url"
                  type="text"
                  class="custom-input"
                  :placeholder="t('searchEngineUrlPlaceholder', '搜索 URL，例如 https://example.com/search?q=%s')"
                />
              </div>
              <div class="input-container">
                <input
                  id="custom-engine-icon"
                  v-model="form.icon"
                  type="text"
                  class="custom-input"
                  :placeholder="t('searchEngineIconPlaceholder', '图标 URL（可选）')"
                />
              </div>
              <button id="add-custom-engine" type="button" class="custom-button" @click="addCustomEngine">
                {{ t('addSearchEngineButton', '添加搜索引擎') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
