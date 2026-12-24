<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import IconSvg from '@/components/common/IconSvg.vue';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();

function onGlobalClick(): void {
  ui.closeContextMenu();
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') ui.closeContextMenu();
}

onMounted(() => {
  window.addEventListener('click', onGlobalClick);
  window.addEventListener('keydown', onKeydown);
  window.addEventListener('resize', onGlobalClick);
  window.addEventListener('scroll', onGlobalClick, true);
});

onBeforeUnmount(() => {
  window.removeEventListener('click', onGlobalClick);
  window.removeEventListener('keydown', onKeydown);
  window.removeEventListener('resize', onGlobalClick);
  window.removeEventListener('scroll', onGlobalClick, true);
});

function runItem(index: number): void {
  const item = ui.contextMenu.items[index];
  ui.closeContextMenu();
  if (item?.action) void item.action();
}
</script>

<template>
  <div
    v-if="ui.contextMenu.visible"
    class="custom-context-menu"
    :style="{ display: 'block', left: ui.contextMenu.x + 'px', top: ui.contextMenu.y + 'px' }"
    @click.stop
  >
    <template v-for="(item, index) in ui.contextMenu.items" :key="index">
      <div v-if="item.divider" class="custom-context-menu-divider"></div>
      <div
        v-else
        class="custom-context-menu-item"
        :style="item.danger ? { color: '#ef4444' } : undefined"
        @click="runItem(index)"
      >
        <IconSvg v-if="item.icon" :name="item.icon" />
        <span>{{ item.label }}</span>
      </div>
    </template>
  </div>
</template>
