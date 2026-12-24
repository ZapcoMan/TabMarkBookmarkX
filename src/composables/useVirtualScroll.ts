import { computed, ref, toValue, watch } from 'vue';
import type { MaybeRefOrGetter } from 'vue';

export function useVirtualScroll<T>(source: MaybeRefOrGetter<T[]>, pageSize = 120) {
  const limit = ref(pageSize);

  watch(
    () => (toValue(source) ?? []).length,
    () => {
      if (limit.value < pageSize) limit.value = pageSize;
    },
  );

  const visibleItems = computed<T[]>(() => (toValue(source) ?? []).slice(0, limit.value));
  const hasMore = computed<boolean>(() => (toValue(source) ?? []).length > limit.value);

  function loadMore(): void {
    if (!hasMore.value) return;
    limit.value = Math.min(limit.value + pageSize, (toValue(source) ?? []).length);
  }

  function reset(): void {
    limit.value = pageSize;
  }

  return { visibleItems, hasMore, loadMore, reset };
}
