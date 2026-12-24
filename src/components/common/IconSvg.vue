<script setup lang="ts">
import { computed } from 'vue';
import { ICONS } from '@/shared/icons';

const props = defineProps<{ name: string }>();
const html = computed(() => ICONS[props.name] ?? '');
</script>

<template>
  <span class="icon-svg" aria-hidden="true" v-html="html"></span>
</template>
