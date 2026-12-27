import { createApp, type Component } from 'vue';
import { createPinia } from 'pinia';
import '@/styles/output.css';
import '@/styles/styles.css';
import '@/styles/sidepanel.css';
import { applyDocumentI18n } from '@/shared/i18n';

/** newtab 与 sidepanel 共用的应用挂载入口，避免两份 main.ts 重复维护 */
export function mountExtensionApp(rootComponent: Component, mountSelector = '#app'): void {
  const app = createApp(rootComponent);
  app.use(createPinia());
  applyDocumentI18n();
  app.mount(mountSelector);
}
