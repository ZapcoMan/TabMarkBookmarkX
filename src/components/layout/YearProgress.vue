<script setup lang="ts">
import { computed } from 'vue';
import { t } from '@/shared/i18n';

const yearProgress = computed(() => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1).getTime();
  const end = new Date(now.getFullYear() + 1, 0, 1).getTime();
  return ((now.getTime() - start) / (end - start)) * 100;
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
