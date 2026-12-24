import { createApp } from 'vue';
import { createPinia } from 'pinia';
import '@/styles/output.css';
import '@/styles/styles.css';
import '@/styles/sidepanel.css';
import { applyDocumentI18n } from '@/shared/i18n';
import App from './App.vue';

const app = createApp(App);
app.use(createPinia());
applyDocumentI18n();
app.mount('#app');
