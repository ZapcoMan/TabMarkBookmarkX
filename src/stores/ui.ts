import { defineStore } from 'pinia';
import { computed, reactive, ref } from 'vue';
import type { BookmarkNode } from '@/shared/types';
import { isEmbeddableUrl } from '@/shared/url-safety';

export interface ContextMenuItem {
  label: string;
  icon?: string;
  divider?: boolean;
  danger?: boolean;
  action?: () => void | Promise<void>;
}

export interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  items: ContextMenuItem[];
}

export interface ConfirmDialogState {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: (() => void | Promise<void>) | null;
}

export interface QrDialogState {
  visible: boolean;
  url: string;
  title: string;
}

export interface EditBookmarkState {
  visible: boolean;
  id: string;
  title: string;
  url: string;
  kind: 'bookmark' | 'quickLink';
  fixedId?: string;
  onSaved?: () => void;
}

export interface EditFolderState {
  visible: boolean;
  id: string;
  title: string;
  onSaved?: () => void;
}

export interface SearchEngineDialogState {
  visible: boolean;
}

export const useUiStore = defineStore('ui', () => {
  const toastMessage = ref('');
  const toastVisible = ref(false);
  const settingsOpen = ref(false);
  const activeSettingsTab = ref('appearance');
  const sideFrameUrl = ref('');
  const sidebarCollapsed = ref(localStorage.getItem('sidebarCollapsed') === 'true');
  const contextMenu = reactive<ContextMenuState>({ visible: false, x: 0, y: 0, items: [] });
  const confirmDialog = reactive<ConfirmDialogState>({
    visible: false,
    title: '',
    message: '',
    confirmLabel: '',
    onConfirm: null,
  });
  const qrDialog = reactive<QrDialogState>({ visible: false, url: '', title: '' });
  const editBookmark = reactive<EditBookmarkState>({
    visible: false,
    id: '',
    title: '',
    url: '',
    kind: 'bookmark',
  });
  const editFolder = reactive<EditFolderState>({ visible: false, id: '', title: '' });
  const searchEngineDialog = reactive<SearchEngineDialogState>({ visible: false });
  const settingsUpdateTipVisible = ref(false);
  const featureTip = reactive<{ visible: boolean; message: string; key: string }>({
    visible: false,
    message: '',
    key: '',
  });

  let toastTimer: number | undefined;

  function showToast(message: string, duration = 2500): void {
    toastMessage.value = message;
    toastVisible.value = true;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastVisible.value = false;
    }, duration);
  }

  function openContextMenu(x: number, y: number, items: ContextMenuItem[]): void {
    contextMenu.items = items;
    contextMenu.visible = true;
    contextMenu.x = Math.min(x, window.innerWidth - 220);
    contextMenu.y = Math.min(y, window.innerHeight - Math.max(60, items.length * 38 + 10));
  }

  function closeContextMenu(): void {
    contextMenu.visible = false;
  }

  function askConfirm(
    title: string,
    message: string,
    onConfirm: () => void | Promise<void>,
    confirmLabel = '',
  ): void {
    confirmDialog.title = title;
    confirmDialog.message = message;
    confirmDialog.confirmLabel = confirmLabel;
    confirmDialog.onConfirm = onConfirm;
    confirmDialog.visible = true;
  }

  function closeConfirm(): void {
    confirmDialog.visible = false;
    confirmDialog.onConfirm = null;
    confirmDialog.confirmLabel = '';
  }

  function openQr(url: string, title: string): void {
    qrDialog.url = url;
    qrDialog.title = title;
    qrDialog.visible = true;
  }

  function closeQr(): void {
    qrDialog.visible = false;
  }

  function openEditBookmark(
    bookmark: Pick<BookmarkNode, 'id' | 'title' | 'url'>,
    onSaved?: () => void,
    kind: 'bookmark' | 'quickLink' = 'bookmark',
    fixedId?: string,
  ): void {
    editBookmark.id = bookmark.id;
    editBookmark.title = bookmark.title;
    editBookmark.url = bookmark.url ?? '';
    editBookmark.kind = kind;
    editBookmark.fixedId = fixedId;
    editBookmark.onSaved = onSaved;
    editBookmark.visible = true;
  }

  function openEditFolder(folder: { id: string; title: string }, onSaved?: () => void): void {
    editFolder.id = folder.id;
    editFolder.title = folder.title;
    editFolder.onSaved = onSaved;
    editFolder.visible = true;
  }

  function openSettings(tab = 'appearance'): void {
    activeSettingsTab.value = tab;
    settingsOpen.value = true;
  }

  function closeSettings(): void {
    settingsOpen.value = false;
  }

  function toggleSidebar(): void {
    sidebarCollapsed.value = !sidebarCollapsed.value;
    localStorage.setItem('sidebarCollapsed', String(sidebarCollapsed.value));
  }

  function openSideFrame(url: string): void {
    sideFrameUrl.value = isEmbeddableUrl(url) ? url : '';
  }

  function closeSideFrame(): void {
    sideFrameUrl.value = '';
  }

  const toastText = computed(() => toastMessage.value);

  return {
    toastMessage,
    toastText,
    toastVisible,
    settingsOpen,
    activeSettingsTab,
    sideFrameUrl,
    sidebarCollapsed,
    contextMenu,
    confirmDialog,
    qrDialog,
    editBookmark,
    editFolder,
    searchEngineDialog,
    settingsUpdateTipVisible,
    featureTip,
    showToast,
    openContextMenu,
    closeContextMenu,
    askConfirm,
    closeConfirm,
    openQr,
    closeQr,
    openEditBookmark,
    openEditFolder,
    openSettings,
    closeSettings,
    toggleSidebar,
    openSideFrame,
    closeSideFrame,
  };
});
