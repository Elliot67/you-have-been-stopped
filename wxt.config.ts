import { defineConfig } from 'wxt';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ['@wxt-dev/module-vue', '@wxt-dev/i18n/module'],
  imports: false,
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    homepage_url: 'https://github.com/Elliot67/you-have-been-stopped',
    permissions: ['storage', 'tabs'],
    // Also requestable again from the onboarding page when the user withheld it (Firefox, Chrome site access).
    host_permissions: ['<all_urls>'],
    // Toolbar icon declared explicitly: Firefox does not always fall back to `icons` (auto-detected from public/icon/).
    action: { default_icon: { 16: 'icon/16.png', 32: 'icon/32.png' } },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'you-have-been-stopped@extension',
              strict_min_version: '140.0',
              data_collection_permissions: { required: ['none'] },
            },
            gecko_android: { strict_min_version: '142.0' },
          },
        }
      : {}),
  }),
});
