<script setup lang="ts">
import { ref, watch } from 'vue';
import { t } from '@/shared/i18n';
import { useUiStore } from '@/stores/ui';
import { copyImage, copyText, downloadDataUrl, generateQrDataUrl } from '@/utils/qr';

const ui = useUiStore();
const dataUrl = ref('');
const error = ref('');

watch(
  () => [ui.qrDialog.visible, ui.qrDialog.url] as const,
  async ([visible, url]) => {
    if (!visible || !url) return;
    error.value = '';
    try {
      dataUrl.value = await generateQrDataUrl(url, 220);
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'QR code failed';
    }
  },
  { immediate: true },
);

async function copyQr(): Promise<void> {
  if (!dataUrl.value) return;
  // 优先以图片形式复制二维码；不支持图片剪贴板时回退为复制对应链接
  const ok = await copyImage(dataUrl.value);
  if (ok) {
    ui.showToast(t('qrCopied', '二维码已复制'));
    return;
  }
  const linkOk = await copyText(ui.qrDialog.url);
  ui.showToast(t(linkOk ? 'qrLinkCopied' : 'copyLinkFailed', linkOk ? '已复制二维码链接' : '复制失败'));
}

function downloadQr(): void {
  if (!dataUrl.value) return;
  downloadDataUrl(dataUrl.value, `${(ui.qrDialog.title || 'tabmarkbookmarkx-qr').slice(0, 30)}.png`);
}

function close(): void {
  ui.closeQr();
}
</script>

<template>
  <div v-if="ui.qrDialog.visible" class="modal qr-dialog" style="display: block" @click.self="close">
    <div class="modal-content" style="max-width: 360px; text-align: center">
      <span class="close-button" style="cursor: pointer" @click="close">&times;</span>
      <h2 style="font-size: 16px; font-weight: 600; margin-bottom: 12px">{{ t('qrCodeTitle', '二维码') }}</h2>
      <p style="font-size: 13px; color: #717882; margin-bottom: 12px; word-break: break-all">{{ ui.qrDialog.title }}</p>
      <img v-if="dataUrl" :src="dataUrl" alt="QR Code" style="width: 220px; height: 220px; margin: 0 auto; display: block" />
      <p v-else style="color: #ef4444; font-size: 12px">{{ error }}</p>
      <div class="form-buttons" style="margin-top: 16px; display: flex; gap: 10px; justify-content: center">
        <button type="button" class="cancel-button" @click="copyQr">{{ t('copyQrCode', '复制二维码') }}</button>
        <button type="button" class="primary-button" @click="downloadQr">{{ t('downloadQrCode', '下载二维码') }}</button>
      </div>
    </div>
  </div>
</template>
