<script setup lang="ts">
import { computed, ref, watch } from 'vue';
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

const { visibleItems, hasMore, loadMore, reset } = useVirtualScroll(() => bookmarks.children, 120);

watch(() => bookmarks.currentFolderId, () => reset());

function onScroll(): void {
  if (hasMore.value) loadMore();
}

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
  </div>
</template>
