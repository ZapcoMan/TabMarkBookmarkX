<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { t } from '@/shared/i18n';

// new Date() 非响应式，需引入随时间更新的 ref 作为依赖，否则进度永不刷新
const now = ref(Date.now());
let timer: number | undefined;

onMounted(() => {
  timer = window.setInterval(() => {
    now.value = Date.now();
  }, 60000);
});

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer);
});

const yearProgress = computed(() => {
  const current = new Date(now.value);
  const start = new Date(current.getFullYear(), 0, 1).getTime();
  const end = new Date(current.getFullYear() + 1, 0, 1).getTime();
  return ((now.value - start) / (end - start)) * 100;
});

const activeSegments = computed(() => Math.min(12, Math.max(0, Math.floor(yearProgress.value / (100 / 12)))));
const percentageText = computed(() => `${yearProgress.value.toFixed(2)}%`);
</script>

<template>
  <div class="year-progress">
    <span>{{ t('yearProgress', '年度进度') }}</span>
    <div class="progress-bar">
      <div v-for="i in 12" :key="i" :class="{ active: i <= activeSegments }"></div>
    </div>
    <span class="progress-percentage">{{ percentageText }}</span>
  </div>
</template>
