import { onBeforeUnmount, onMounted, watch } from 'vue';
import type { Ref } from 'vue';
import Sortable from 'sortablejs';
import type { Options } from 'sortablejs';

export function useSortable(container: Ref<HTMLElement | null>, options: Options): {
  refresh: () => void;
} {
  let instance: Sortable | null = null;

  function destroy(): void {
    instance?.destroy();
    instance = null;
  }

  function init(): void {
    destroy();
    if (!container.value) return;
    instance = Sortable.create(container.value, {
      animation: 150,
      ...options,
    });
  }

  onMounted(() => {
    init();
  });

  watch(container, (el) => {
    if (el) init();
  });

  onBeforeUnmount(destroy);

  return { refresh: init };
}
