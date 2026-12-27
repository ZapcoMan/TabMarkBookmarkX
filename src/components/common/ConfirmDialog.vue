<script setup lang="ts">
import { ref } from 'vue';
import { t } from '@/shared/i18n';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const busy = ref(false);

async function confirm(): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  try {
    const action = ui.confirmDialog.onConfirm;
    ui.closeConfirm();
    if (action) await action();
  } finally {
    busy.value = false;
  }
}

function cancel(): void {
  ui.closeConfirm();
}
</script>

<template>
  <div v-if="ui.confirmDialog.visible" id="confirm-dialog" class="modal" style="display: block" @click.self="cancel">
    <div class="modal-content">
      <h2 id="confirm-dialog-title">{{ ui.confirmDialog.title || t('confirmDeleteTitle', '确认删除') }}</h2>
      <p id="confirm-dialog-message">{{ ui.confirmDialog.message }}</p>
      <p id="confirm-delete-quick-link-message"></p>
      <div class="buttons">
        <button id="cancel-delete-button" class="cancel-button" type="button" @click="cancel">
          {{ t('cancelButton', '取消') }}
        </button>
        <button id="confirm-delete-button" class="delete-button" type="button" :disabled="busy" @click="confirm">
          {{ ui.confirmDialog.confirmLabel || t('confirmDeleteButton', '删除') }}
        </button>
      </div>
    </div>
  </div>
</template>
