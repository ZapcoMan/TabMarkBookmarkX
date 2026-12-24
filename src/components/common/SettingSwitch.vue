<script setup lang="ts">
const model = defineModel<boolean>({ required: true });
defineProps<{ id: string; label: string }>();
</script>

<template>
  <div class="setting-option">
    <label :for="id" class="switch-label">{{ label }}</label>
    <label class="switch">
      <input :id="id" type="checkbox" :checked="model" @change="model = ($event.target as HTMLInputElement).checked" />
      <span class="slider round"></span>
    </label>
  </div>
</template>
