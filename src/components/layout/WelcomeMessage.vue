<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { t } from '@/shared/i18n';
import { useSettingsStore } from '@/stores/settings';
import {
  MAX_WELCOME_USER_NAME_LENGTH,
  resolveWelcomeMessage,
  resolveWelcomeUserName,
} from '@/utils/welcome';

const settingsStore = useSettingsStore();
const now = ref(Date.now());
let clockTimer: number | undefined;

function updateClock(): void {
  now.value = Date.now();
}

const greeting = computed(() => {
  const hour = new Date(now.value).getHours();
  if (hour < 12) return t('morningGreeting', 'Good morning');
  if (hour < 18) return t('afternoonGreeting', 'Good afternoon');
  return t('eveningGreeting', 'Good evening');
});

const defaultUserName = computed(() => t('defaultWelcomeName', 'Friend'));

const userName = computed(() => {
  let legacyUserName: string | null = null;
  try {
    legacyUserName = localStorage.getItem('userName');
  } catch {
    legacyUserName = null;
  }
  return resolveWelcomeUserName(settingsStore.settings.welcomeUserName, legacyUserName, defaultUserName.value);
});

const customEnabled = computed(() => settingsStore.settings.enableCustomWelcomeMessage === true);

const displayMessage = computed(() =>
  resolveWelcomeMessage({
    enabled: customEnabled.value,
    template: settingsStore.settings.customWelcomeMessage,
    greeting: greeting.value,
    userName: userName.value,
  }),
);

function editName(): void {
  if (customEnabled.value) return;
  const input = window.prompt(t('namePrompt', '请输入你的名字'), userName.value);
  if (input === null) return;
  const next = input.trim().slice(0, MAX_WELCOME_USER_NAME_LENGTH) || defaultUserName.value;
  try {
    localStorage.setItem('userName', next);
  } catch {
    // ignore
  }
  void settingsStore.update('welcomeUserName', next);
}

onMounted(() => {
  clockTimer = window.setInterval(updateClock, 60000);
});

onBeforeUnmount(() => {
  if (clockTimer !== undefined) window.clearInterval(clockTimer);
});

defineExpose({ refresh: updateClock });
</script>

<template>
  <span class="welcome-text" :class="{ 'welcome-text-custom': customEnabled }" @click="editName">
    {{ displayMessage }}
  </span>
</template>
