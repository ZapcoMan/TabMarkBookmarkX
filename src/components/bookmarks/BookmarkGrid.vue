<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import BookmarkCard from '@/components/bookmarks/BookmarkCard.vue';
import FolderCard from '@/components/bookmarks/FolderCard.vue';
import { t } from '@/shared/i18n';
import { useBookmarksStore } from '@/stores/bookmarks';
import { useSettingsStore } from '@/stores/settings';
import { useVirtualScroll } from '@/composables/useVirtualScroll';
import { useSortable } from '@/composables/useSortable';

const bookmarks = useBookmarksStore();
const settingsStore = useSettingsStore();
const listRef = ref<HTMLElement | null>(null);
const sentinelRef = ref<HTMLElement | null>(null);

const { visibleItems, hasMore, loadMore, reset } = useVirtualScroll(() => bookmarks.children, 120);

watch(() => bookmarks.currentFolderId, () => reset());

function onScroll(): void {
  if (hasMore.value) loadMore();
}

// #bookmarks-list 为 height:auto，自身不产生滚动，@scroll 永不触发。
// 用 IntersectionObserver 观察列表底部哨兵，随外层滚动容器接近视口时增量加载。
let observer: IntersectionObserver | null = null;

function loadMoreAndRecheck(): void {
  if (!hasMore.value) return;
  loadMore();
  // DOM 增长后重新观察哨兵，强制重新求交，确保持续加载直至哨兵离开预加载区
  void nextTick(() => {
    if (sentinelRef.value && observer) {
      observer.unobserve(sentinelRef.value);
      observer.observe(sentinelRef.value);
    }
  });
}

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') return;
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMoreAndRecheck();
    },
    { root: null, rootMargin: '600px 0px' },
  );
  if (sentinelRef.value) observer.observe(sentinelRef.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});

useSortable(listRef, {
  draggable: '.bookmark-card',
  ghostClass: 'sortable-ghost',
  chosenClass: 'sortable-chosen',
  animation: 150,
  onEnd: (event) => {
    const id = (event.item as HTMLElement).dataset.id;
    if (!id) return;
    const newIndex = event.newIndex ?? event.oldIndex ?? 0;
    if (event.oldIndex === event.newIndex) return;
    void bookmarks.moveBookmark(id, bookmarks.currentFolderId, newIndex);
  },
});

const listStyle = computed<Record<string, string>>(() => ({
  gridTemplateColumns: `repeat(auto-fit, minmax(${settingsStore.settings.bookmarkWidth}px, 1fr))`,
}));

const containerStyle = computed<Record<string, string>>(() => ({
  width: `${settingsStore.settings.bookmarkContainerWidth}%`,
}));

const isEmpty = computed(() => !bookmarks.loading && visibleItems.value.length === 0);

function openBreadcrumb(id: string): void {
  void bookmarks.openFolder(id);
}
</script>

<template>
  <div class="bookmarks-container loaded" :class="{ loading: bookmarks.loading }" :style="containerStyle">
    <div id="folder-name" class="folder-name">
      <template v-for="(crumb, index) in bookmarks.breadcrumbs" :key="crumb.id">
        <span class="breadcrumb-item" :data-path="crumb.title" @click="openBreadcrumb(crumb.id)">{{ crumb.title }}</span>
        <span v-if="index < bookmarks.breadcrumbs.length - 1" class="breadcrumb-separator">&gt;</span>
      </template>
    </div>
    <div
      id="bookmarks-list"
      ref="listRef"
      class="flex flex-wrap gap-4 justify-center flex-grow"
      :data-parent-id="bookmarks.currentFolderId"
      :style="listStyle"
      @scroll.passive="onScroll"
    >
      <template v-for="(item, index) in visibleItems" :key="item.id">
        <BookmarkCard v-if="item.url" :bookmark="item" :index="index" />
        <FolderCard v-else :folder="item" :index="index" />
      </template>
      <template v-if="bookmarks.loading && visibleItems.length === 0">
        <div v-for="i in 14" :key="i" class="bookmark-placeholder"></div>
      </template>
      <div v-if="isEmpty" style="width: 100%; text-align: center; color: #94a3b8; padding: 24px 0">
        {{ t('emptyFolderTip', '这个文件夹里还没有书签') }}
      </div>
    </div>
    <div ref="sentinelRef" class="bookmarks-load-sentinel" aria-hidden="true"></div>
  </div>
</template>

<style scoped>
.bookmarks-load-sentinel {
  width: 100%;
  height: 1px;
  flex-shrink: 0;
}
</style>
