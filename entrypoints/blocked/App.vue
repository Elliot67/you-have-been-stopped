<script lang="ts" setup>
import { computed, onMounted, onScopeDispose, ref } from 'vue';
import { browser } from 'wxt/browser';
import MikeIllustration from '@/components/MikeIllustration.vue';
import { parseBlockedTarget } from '@/utils/blocked-page';
import { BYPASS_WAIT_MS, HEARTBEAT_MS, blockingGroups } from '@/utils/content-logic';
import { displayGroupName, formatResetsAt } from '@/utils/display';
import { formatDuration, formatTimer } from '@/utils/format';
import { t } from '@/utils/i18n';
import { sendMessage } from '@/utils/messaging';
import type { PageState } from '@/utils/types';

/**
 * Blocked page of the "separate page" block mode: the tab is sent here when the time is up,
 * and goes back to the blocked address as soon as it is no longer blocked this way.
 */
document.title = `${t('content_timesUp')} - ${t('extName')}`;

const target = parseBlockedTarget(location.search);
const host = target ? new URL(target).hostname.replace(/^www\./, '') : '';
const state = ref<PageState | null>(null);

const groups = computed(() => (state.value ? blockingGroups(state.value).map(displayGroupName) : []));
const usage = computed(() =>
  state.value
    ? t('content_usedOfBudget', [
        formatTimer(Math.min(state.value.usedSeconds, state.value.budgetSeconds)),
        formatTimer(state.value.budgetSeconds),
      ])
    : '',
);
const resetsAt = computed(() => (state.value ? formatResetsAt(state.value.resetsAt) : ''));
const durations = computed(() => state.value?.bypassDurationsSeconds ?? []);

function goBack() {
  if (target) location.replace(target);
}

/** Back to the site when its time is no longer up, or when its groups no longer use this block mode. */
async function refresh() {
  if (!target) return;
  try {
    const next = await sendMessage('peekState', { url: target });
    if (!next.expired || next.blockMode !== 'page') goBack();
    else state.value = next;
  } catch {
    // Background not reachable: the next refresh tries again.
  }
}

// Bypass wait: 5 s of visible time, like the blocking screen.
const visibleMs = ref(0);
const ready = computed(() => visibleMs.value >= BYPASS_WAIT_MS);
let lastTick = performance.now();
const waitTimer = window.setInterval(() => {
  const now = performance.now();
  if (!document.hidden) visibleMs.value += now - lastTick;
  lastTick = now;
  if (ready.value) window.clearInterval(waitTimer);
}, 250);

const pending = ref(false);
async function grant(seconds: number) {
  if (!state.value || !ready.value || pending.value) return;
  pending.value = true;
  try {
    await sendMessage('grantBypass', { groupIds: state.value.expiredGroupIds, seconds });
    goBack();
  } catch {
    pending.value = false;
  }
}

const refreshTimer = window.setInterval(() => void refresh(), HEARTBEAT_MS);
const onVisibilityChange = () => {
  if (!document.hidden) void refresh();
};
onMounted(() => {
  document.addEventListener('visibilitychange', onVisibilityChange);
  void refresh();
});
onScopeDispose(() => {
  window.clearInterval(waitTimer);
  window.clearInterval(refreshTimer);
  document.removeEventListener('visibilitychange', onVisibilityChange);
});
</script>

<template>
  <main class="page">
    <div class="card card--roomy blocked" data-testid="blocked-page">
      <MikeIllustration pose="stop" :size="120" />

      <p class="meta">
        <span v-for="(name, index) in groups" :key="index" class="chip">{{ name }}</span>
        <span class="host">{{ host }}</span>
      </p>

      <h1 class="title">
        <span class="title__mark">{{ t('content_timesUp') }}</span>
      </h1>

      <template v-if="state">
        <p>{{ usage }}</p>
        <p class="text-muted">{{ resetsAt }}</p>
      </template>

      <section v-if="durations.length > 0" class="bypass">
        <p>{{ t('content_needMore') }}</p>
        <div class="bypass__buttons">
          <button
            v-for="seconds in durations"
            :key="seconds"
            type="button"
            class="btn"
            :class="{ 'btn--primary': ready }"
            :disabled="!ready || pending"
            :data-testid="`blocked-bypass-${seconds}`"
            @click="grant(seconds)"
          >
            +{{ formatDuration(seconds) }}
          </button>
        </div>
      </section>

      <div class="actions">
        <button type="button" class="btn btn--ghost" @click="sendMessage('closeTab').catch(() => {})">
          {{ t('content_closeTab') }}
        </button>
        <button type="button" class="btn btn--ghost" @click="browser.runtime.openOptionsPage()">
          {{ t('content_settings') }}
        </button>
      </div>
    </div>
  </main>
</template>

<style scoped>
.page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  min-height: 100dvh;
  padding: var(--space-5) var(--space-4);
}

.blocked {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  width: 100%;
  max-width: 480px;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.host {
  color: var(--color-ink-muted);
}

.title {
  margin: 0;
  font-size: 32px;
  line-height: 40px;
}

.title__mark {
  padding: 0 var(--space-2);
  background: var(--color-accent);
  color: var(--color-on-accent);
  border-radius: var(--radius-sm);
}

.bypass {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 100%;
  padding-top: var(--space-2);
}

.bypass__buttons,
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.actions {
  justify-content: space-between;
  width: 100%;
  padding-top: var(--space-2);
}
</style>
