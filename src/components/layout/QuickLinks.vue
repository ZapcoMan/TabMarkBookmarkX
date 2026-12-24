<script setup lang="ts">
import { onMounted, watch } from 'vue';
import { useQuickLinksStore } from '@/stores/quickLinks';
import { useSettingsStore } from '@/stores/settings';
import { useOpenUrl } from '@/composables/useOpenUrl';
import type { QuickLinkItem } from '@/shared/types';

const quickLinks = useQuickLinksStore();
const settingsStore = useSettingsStore();
const { openUrl } = useOpenUrl();

function onClick(item: QuickLinkItem): void {
  void openUrl(item.url);
}

function onImageError(event: Event): void {
  const img = event.target as HTMLImageElement;
  if (img.dataset.fallback) return;
  img.dataset.fallback = '1';
  img.src = '/images/placeholder-icon.svg';
}

function refreshIfNeeded(): void {
  if (quickLinks.items.length === 0) void quickLinks.refresh();
}

onMounted(refreshIfNeeded);
watch(() => settingsStore.settings.enableQuickLinks, (enabled) => {
  if (enabled) refreshIfNeeded();
});
</script>

<template>
  <div
    v-for="item in quickLinks.items"
    :key="item.url"
    class="quick-link-item-container"
    :data-url="item.url"
    :data-domain="item.domain"
  >
    <a class="quick-link-item" :href="item.url" :title="item.name" @click.prevent="onClick(item)">
      <img :src="item.icon" :alt="item.name" @error="onImageError" />
    </a>
    <span>{{ item.name }}</span>
  </div>
</template>
