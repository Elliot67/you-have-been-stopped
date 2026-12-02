import { createApp } from 'vue';

import '@/assets/styles/tokens.css';
import '@/assets/styles/base.css';
import { uiLanguage } from '@/utils/i18n';
import App from './App.vue';

document.documentElement.lang = uiLanguage();
createApp(App).mount('#app');
