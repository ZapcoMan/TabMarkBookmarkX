<script setup lang="ts">
import { ref, watch } from 'vue';
import { t } from '@/shared/i18n';
import { useBookmarksStore } from '@/stores/bookmarks';
import { useQuickLinksStore } from '@/stores/quickLinks';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();
const bookmarks = useBookmarksStore();
const quickLinks = useQuickLinksStore();

const name = ref('');
const url = ref('');
const saving = ref(false);

watch(
  () => ui.editBookmark.visible,
  (visible) => {
    if (!visible) return;
    name.value = ui.editBookmark.title;
    url.value = ui.editBookmark.url;
  },
);

function close(): void {
  ui.editBookmark.visible = false;
  ui.editBookmark.onSaved = undefined;
}

async function submit(): Promise<void> {
  if (saving.value) return;
  const title = name.value.trim();
  const link = url.value.trim();
  if (!title || !link) return;
  saving.value = true;
  try {
    const state = ui.editBookmark;
    let ok = true;
    if (state.kind === 'quickLink' && state.fixedId) {
      await quickLinks.updateFixedShortcut(state.fixedId, { name: title, url: link });
    } else if (state.id) {
      ok = await bookmarks.updateBookmark(state.id, { title, url: link });
    }
    if (!ok) {
      ui.showToast(t('saveFailed', '保存失败'));
      return;
    }
    const callback = state.onSaved;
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
    v-if="ui.editBookmark.visible"
    id="edit-dialog"
    class="modal"
    style="display: block"
    @click.self="close"
  >
    <div class="modal-content">
      <span class="close-button" @click="close">&times;</span>
      <h2>{{ t('editDialogTitle', '编辑书签') }}</h2>
      <form id="edit-form" @submit.prevent="submit">
        <label for="edit-name">{{ t('editNameLabel', '名称') }}</label>
        <input id="edit-name" v-model="name" type="text" name="name" required />
        <label for="edit-url">{{ t('editUrlLabel', '网址') }}</label>
        <input id="edit-url" v-model="url" type="url" name="url" required />
        <div class="form-buttons">
          <button type="button" class="cancel-button" @click="close">{{ t('cancelButton', '取消') }}</button>
          <button type="submit" :disabled="saving">{{ t('saveButton', '保存') }}</button>
        </div>
      </form>
    </div>
  </div>
</template>
