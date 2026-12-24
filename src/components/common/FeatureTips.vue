<script setup lang="ts">
import { t } from '@/shared/i18n';
import IconSvg from '@/components/common/IconSvg.vue';

defineProps<{ visible: boolean; message: string }>();
const emit = defineEmits<{ (e: 'close'): void }>();
</script>

<template>
  <div v-if="visible" class="feature-tips">
    <div class="tip-content">
      <IconSvg name="info" />
      <div class="tip-text">
        <p><strong>{{ t('newFeatureTitle', '新功能') }}</strong></p>
        <p>{{ message }}</p>
      </div>
      <button class="tip-close" type="button" @click="emit('close')">
        <IconSvg name="close" />
      </button>
    </div>
  </div>
</template>
