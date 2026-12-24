<script setup lang="ts">
import { computed, ref } from 'vue';
import { t } from '@/shared/i18n';

const userName = ref(localStorage.getItem('userName') || 'Sowhale');

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return t('morningGreeting', 'Good morning');
  if (hour < 18) return t('afternoonGreeting', 'Good afternoon');
  return t('eveningGreeting', 'Good evening');
});

function editName(): void {
  const input = window.prompt(t('namePrompt', '请输入你的名字'), userName.value);
  if (input === null) return;
  const next = input.trim().slice(0, 24) || 'Sowhale';
  userName.value = next;
  try {
    localStorage.setItem('userName', next);
  } catch {
    // ignore
  }
}

defineExpose({ refresh: () => (userName.value = localStorage.getItem('userName') || 'Sowhale') });
</script>

<template>
  <span class="welcome-text" @click="editName">{{ greeting }}, {{ userName }}!</span>
</template>
