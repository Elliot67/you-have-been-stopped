import { createApp } from 'vue';

import '@/assets/styles/tokens.css';
import '@/assets/styles/base.css';
import { t, uiLanguage } from '@/utils/i18n';
import App from './App.vue';

document.title = `${t('options_pageTitle')} - ${t('extName')}`;
document.documentElement.lang = uiLanguage();

createApp(App).mount('#app');
