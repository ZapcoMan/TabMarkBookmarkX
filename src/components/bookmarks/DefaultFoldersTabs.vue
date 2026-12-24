<script setup lang="ts">
import { computed } from 'vue';
import { useBookmarksStore } from '@/stores/bookmarks';
import { useUiStore } from '@/stores/ui';

const bookmarks = useBookmarksStore();
const ui = useUiStore();

const showTabs = computed(() => bookmarks.defaultFolders.length > 1);
</script>

<template>
  <div
    class="default-folders-tabs"
    :class="{
      show: showTabs,
      'sidebar-expanded': !ui.sidebarCollapsed,
      'sidebar-collapsed': ui.sidebarCollapsed,
    }"
  >
    <div class="tabs-container">
      <button
        v-for="folder in bookmarks.defaultFolders"
        :key="folder.id"
        type="button"
        class="folder-tab"
        :class="{ active: bookmarks.currentFolderId === folder.id }"
        :data-folder-id="folder.id"
        :data-order="folder.order"
        :data-name="folder.name"
        :title="folder.name"
        style="border: none; padding: 0"
        @click="bookmarks.openFolder(folder.id)"
      ></button>
    </div>
  </div>
</template>
