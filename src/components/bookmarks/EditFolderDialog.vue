<script setup lang="ts">
import { ref, watch } from 'vue';
import { t } from '@/shared/i18n';
import { useBookmarksStore } from '@/stores/bookmarks';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const bookmarks = useBookmarksStore();
const name = ref('');
const saving = ref(false);

watch(
  () => ui.editFolder.visible,
  (visible) => {
    if (visible) name.value = ui.editFolder.title;
  },
);

function close(): void {
  ui.editFolder.visible = false;
  ui.editFolder.onSaved = undefined;
}

async function submit(): Promise<void> {
  if (saving.value) return;
  const title = name.value.trim();
  if (!title) return;
  saving.value = true;
  try {
    const ok = await bookmarks.renameFolder(ui.editFolder.id, title);
    if (!ok) {
      ui.showToast(t('saveFailed', '保存失败'));
      return;
    }
    const callback = ui.editFolder.onSaved;
    close();
    if (callback) callback();
    ui.showToast(t('saveSuccess', '保存成功'));
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div
    v-if="ui.editFolder.visible"
    id="edit-category-dialog"
    class="modal"
    style="display: block"
    @click.self="close"
  >
    <div class="modal-content">
      <span class="close-category-button" @click="close">&times;</span>
      <h2>{{ t('renameFolderTitle', '重命名文件夹') }}</h2>
      <form id="edit-category-form" @submit.prevent="submit">
        <label for="edit-category-name">{{ t('nameLabel', '名称') }}</label>
        <input id="edit-category-name" v-model="name" type="text" name="name" required />
        <div class="form-buttons">
          <button type="button" class="cancel-category-button" @click="close">{{ t('cancelButton', '取消') }}</button>
          <button type="submit" :disabled="saving">{{ t('saveButton', '保存') }}</button>
        </div>
      </form>
    </div>
  </div>
</template>
