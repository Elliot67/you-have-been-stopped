<script lang="ts" setup>
import { onMounted, onScopeDispose, ref } from 'vue';
import { browser } from 'wxt/browser';
import MikeIllustration from '@/components/MikeIllustration.vue';
import { t } from '@/utils/i18n';
import { missingHostAccessItem } from '@/utils/storage';

document.title = `${t('onboarding_title')} - ${t('extName')}`;

const ALL_SITES = { origins: ['<all_urls>'] };

const granted = ref(false);
const denied = ref(false);

async function markGranted() {
  granted.value = true;
  denied.value = false;
  await missingHostAccessItem.setValue(false);
}

onMounted(async () => {
  try {
    if (await browser.permissions.contains(ALL_SITES)) await markGranted();
  } catch {
    // Keep the request screen.
  }
});

function onAdded() {
  void browser.permissions.contains(ALL_SITES).then(async (ok) => {
    if (ok) await markGranted();
  });
}
browser.permissions.onAdded.addListener(onAdded);
onScopeDispose(() => browser.permissions.onAdded.removeListener(onAdded));

/** Must run directly from the click (user gesture), with no await before the request. */
function grantAccess() {
  browser.permissions.request(ALL_SITES).then(
    async (ok) => {
      if (ok) await markGranted();
      else denied.value = true;
    },
    () => {
      denied.value = true;
    },
  );
}

/** Replaces this tab with the settings (no extra tab left behind). */
function openSettings() {
  window.location.assign(browser.runtime.getURL('/options.html'));
}

async function closeTab() {
  const tab = await browser.tabs.getCurrent();
  if (tab?.id !== undefined) await browser.tabs.remove(tab.id);
  else window.close();
}
</script>

<template>
  <main class="page">
    <section class="card card--roomy onboarding">
      <div class="onboarding__content" aria-live="polite">
        <template v-if="!granted">
          <h1>
            {{ t('onboarding_title') }}
          </h1>
          <p>{{ t('onboarding_why') }}</p>
          <p class="text-muted">{{ t('onboarding_privacy') }}</p>
          <p v-if="denied" class="text-small" role="status">{{ t('onboarding_denied') }}</p>
          <div class="onboarding__actions">
            <button type="button" class="btn btn--primary" data-testid="onboarding-grant" @click="grantAccess">
              {{ t('onboarding_grant') }}
            </button>
          </div>
        </template>
        <template v-else>
          <h1>
            {{ t('onboarding_successTitle') }}
          </h1>
          <p data-testid="onboarding-success">{{ t('onboarding_successBody') }}</p>
          <div class="onboarding__actions">
            <button type="button" class="btn" data-testid="onboarding-open-settings" @click="openSettings">
              {{ t('onboarding_openSettings') }}
            </button>
            <button type="button" class="btn btn--ghost" @click="closeTab">{{ t('onboarding_closeTab') }}</button>
          </div>
        </template>
      </div>
      <!-- Mike explains while access is missing, then sleeps once everything is set up. -->
      <MikeIllustration class="onboarding__mike" :pose="granted ? 'sleep' : 'notice'" />
    </section>
  </main>
</template>

<style scoped>
.page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  min-height: 100dvh;
  padding: max(var(--space-5), env(safe-area-inset-top)) max(var(--space-4), env(safe-area-inset-right))
    max(var(--space-5), env(safe-area-inset-bottom)) max(var(--space-4), env(safe-area-inset-left));
}

/* Content on the left, Mike with his idea on the right (40 %). Stacked on narrow screens, Mike first. */
.onboarding {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  align-items: center;
  gap: var(--space-6);
  width: 100%;
  max-width: 720px;
}

.onboarding__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.onboarding__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

@media (max-width: 560px) {
  .onboarding {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
  }

  .onboarding .onboarding__mike {
    order: -1;
    width: 160px;
  }
}
</style>
