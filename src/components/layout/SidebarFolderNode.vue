<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import IconSvg from '@/components/common/IconSvg.vue';
import { t } from '@/shared/i18n';
import { useBookmarksStore } from '@/stores/bookmarks';
import type { BookmarkNode } from '@/shared/types';

defineOptions({ name: 'SidebarFolderNode' });

const props = defineProps<{ node: BookmarkNode; depth?: number }>();
const bookmarks = useBookmarksStore();

const hasSubfolders = computed(() => (props.node.children ?? []).some((child) => !child.url));
const childFolders = computed(() => (props.node.children ?? []).filter((child) => !child.url));
const expanded = ref(false);

const isAncestorOfCurrent = computed(() => {
  if (props.node.id === bookmarks.currentFolderId) return true;
  return props.node.children?.some((child) => isAncestorIn(child)) ?? false;
});

function isAncestorIn(node: BookmarkNode): boolean {
  if (node.id === bookmarks.currentFolderId) return true;
  return node.children?.some((child) => isAncestorIn(child)) ?? false;
}

const isActive = computed(() => bookmarks.currentFolderId === props.node.id);
const displayTitle = computed(() => {
  if (props.node.title) return props.node.title;
  if (props.node.id === '1') return t('bookmarksBarTitle', 'Bookmarks Bar');
  if (props.node.id === '2') return t('otherBookmarksTitle', 'Other Bookmarks');
  return t('untitledFolder', '未命名文件夹');
});

watch(
  isAncestorOfCurrent,
  (ancestor) => {
    if (ancestor && hasSubfolders.value) expanded.value = true;
  },
  { immediate: true },
);

function handleClick(): void {
  void bookmarks.openFolder(props.node.id);
  if (hasSubfolders.value) expanded.value = true;
}

function toggleExpand(event: Event): void {
  event.stopPropagation();
  expanded.value = !expanded.value;
}
</script>

<template>
  <li
    class="cursor-pointer rounded-lg folder-item-container"
    :class="{ open: expanded, 'bg-emerald-500': isActive }"
    :data-folder-id="node.id"
    :data-title="displayTitle"
    :data-depth="depth ?? 0"
  >
    <div class="folder-item" :style="{ paddingLeft: `${((depth ?? 0) * 16) + 12}px` }" :title="displayTitle" @click="handleClick">
      <span class="material-icons mr-2"><IconSvg name="folder" /></span>
      <span class="folder-label">{{ displayTitle }}</span>
      <span v-if="hasSubfolders" class="material-icons ml-auto folder-toggle" role="button" aria-label="展开或收起子文件夹" @click="toggleExpand">
        <IconSvg :name="expanded ? 'expand_less' : 'chevron_right'" />
      </span>
    </div>
    <ul v-if="childFolders.length > 0" class="pl-4 space-y-2" :style="{ display: expanded ? 'block' : 'none' }">
      <SidebarFolderNode
        v-for="child in childFolders"
        :key="child.id"
        :node="child"
        :depth="(depth ?? 0) + 1"
      />
    </ul>
  </li>
</template>
