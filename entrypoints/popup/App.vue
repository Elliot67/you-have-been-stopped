<script lang="ts" setup>
import { computed, onMounted, onScopeDispose, ref, watch } from 'vue';
import WavySeparator from '@/components/WavySeparator.vue';
import { browser } from 'wxt/browser';
import AppIcon from '@/components/AppIcon.vue';
import ProgressBar from '@/components/ProgressBar.vue';
import WarningIndicator from '@/components/WarningIndicator.vue';
import { useGroups, useMissingHostAccess, useNow, useSettings, useUsage } from '@/composables/storage';
import { displayGroupName, formatResetsAt } from '@/utils/display';
import { formatTimer } from '@/utils/format';
import { t } from '@/utils/i18n';
import { sendMessage } from '@/utils/messaging';
import { getGroupStatus } from '@/utils/status';
import { groupsItem } from '@/utils/storage';
import type { PageState } from '@/utils/types';
import { getGroupWarnings, getWarningMessages } from '@/utils/validation';

const { value: groups } = useGroups();
const { value: settings } = useSettings();
const { value: usage } = useUsage();
const { value: missingHostAccess } = useMissingHostAccess();
const now = useNow(1000);

// Current page

const currentUrl = ref<string | null>(null);
const pageState = ref<PageState | null>(null);
const stateLoaded = ref(false);
const addOpen = ref(false);

/** Host of the current tab when it is a web page (`www.` dropped, as in the site syntax), otherwise null. */
const host = computed(() => {
  if (!currentUrl.value) return null;
  try {
    const url = new URL(currentUrl.value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.hostname.replace(/^www\./, '') || null;
  } catch {
    return null;
  }
});

const tracked = computed(() => pageState.value?.tracked === true);

async function refreshState() {
  if (!currentUrl.value || !host.value) return;
  try {
    pageState.value = await sendMessage('getState', { url: currentUrl.value });
  } catch {
    // Background not reachable: keep the last known state.
  } finally {
    stateLoaded.value = true;
  }
}

onMounted(async () => {
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    currentUrl.value = tab?.url ?? null;
  } catch {
    currentUrl.value = null;
  }
  await refreshState();
});

const refreshId = setInterval(refreshState, 1000);
onScopeDispose(() => clearInterval(refreshId));
watch(groups, refreshState, { deep: true });

/** Appends the current host on a new line of the group's sites and saves. */
async function addToGroup(groupId: string) {
  const site = host.value;
  if (!site) return;
  const stored = await groupsItem.getValue();
  await groupsItem.setValue(
    stored.map((group) => {
      if (group.id !== groupId) return group;
      const base = group.sites.replace(/\s+$/, '');
      return { ...group, sites: base ? `${base}\n${site}` : site };
    }),
  );
  addOpen.value = false;
  await refreshState();
}

// All groups

const rows = computed(() =>
  groups.value.map((group) => {
    const warnings = getWarningMessages(getGroupWarnings(group, settings.value.matchAllSubdomains ?? false));
    return {
      group,
      name: displayGroupName(group),
      status: getGroupStatus(group, usage.value[group.id], now.value),
      warningLabel: warnings.join('. '),
    };
  }),
);

// Navigation

async function openTab(url: string) {
  await browser.tabs.create({ url });
  window.close();
}

function openNewGroup(site?: string | null) {
  const base = browser.runtime.getURL('/options.html');
  void openTab(site ? `${base}#new?site=${encodeURIComponent(site)}` : `${base}#new`);
}

async function openSettings() {
  await browser.runtime.openOptionsPage();
  window.close();
}

function openOnboarding() {
  void openTab(browser.runtime.getURL('/onboarding.html'));
}
</script>

<template>
  <div class="popup">
    <header class="popup__header">
      <h1 class="popup__title">
        {{ t('extName') }}
      </h1>
      <WavySeparator />
    </header>

    <div v-if="missingHostAccess" class="banner" role="alert">
      <WarningIndicator />
      <p class="banner__text text-small">{{ t('popup_missingAccess') }}</p>
      <button type="button" class="btn btn--small" @click="openOnboarding">{{ t('popup_grantAccess') }}</button>
    </div>

    <section
      v-if="host && stateLoaded"
      class="card current"
      data-testid="popup-current"
      :aria-label="t('popup_currentPage')"
    >
      <div class="current__head">
        <span class="current__host">{{ host }}</span>
        <span v-if="tracked && pageState" class="current__chips">
          <span v-for="g in pageState.groups" :key="g.id" class="chip">{{ displayGroupName(g) }}</span>
        </span>
      </div>

      <template v-if="tracked && pageState">
        <div class="current__line">
          <span>{{ pageState.expired ? t('popup_timesUp') : t('popup_leftInPeriod') }}</span>
          <span class="mono">{{ formatTimer(pageState.remainingSeconds) }}</span>
        </div>
        <ProgressBar
          :used="pageState.usedSeconds"
          :total="pageState.budgetSeconds"
          :remaining="pageState.remainingSeconds"
          :label="t('popup_leftInPeriod')"
        />
        <p class="text-small">
          {{ t('popup_usedOfBudget', [formatTimer(pageState.usedSeconds), formatTimer(pageState.budgetSeconds)]) }}
        </p>
        <p v-if="pageState.bypassRemainingSeconds" class="text-small">
          {{ t('popup_bypassRunning', `+${formatTimer(pageState.bypassRemainingSeconds)}`) }}
        </p>
        <p class="text-small text-muted">{{ formatResetsAt(pageState.resetsAt, now) }}</p>
      </template>

      <template v-else>
        <p class="text-small text-muted">{{ t('popup_notTracked') }}</p>
        <template v-if="groups.length > 0">
          <button
            type="button"
            class="btn btn--primary current__add"
            :aria-expanded="addOpen"
            data-testid="popup-add-to-group"
            @click="addOpen = !addOpen"
          >
            <AppIcon name="plus" />{{ t('popup_addToGroup') }}
          </button>
          <ul v-if="addOpen" class="add-list">
            <li v-for="row in rows" :key="row.group.id">
              <button
                type="button"
                class="btn btn--small add-list__item"
                :data-testid="`popup-add-to-group-${row.group.id}`"
                @click="addToGroup(row.group.id)"
              >
                <span class="add-list__name">{{ row.name }}</span>
                <span v-if="!row.group.enabled" class="text-muted">{{ t('popup_off') }}</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                class="btn btn--ghost btn--small"
                data-testid="popup-new-group"
                @click="openNewGroup(host)"
              >
                <AppIcon name="plus" />{{ t('popup_newGroup') }}
              </button>
            </li>
          </ul>
        </template>
      </template>
    </section>

    <section class="groups">
      <h2 class="section-title">{{ t('popup_groups') }}</h2>
      <ul v-if="rows.length > 0" class="groups__list">
        <li
          v-for="row in rows"
          :key="row.group.id"
          class="group-row"
          :class="{ 'group-row--off': !row.group.enabled }"
          :data-testid="`popup-group-${row.group.id}`"
        >
          <span class="group-row__name">
            <span class="group-row__label">{{ row.name }}</span>
            <WarningIndicator v-if="row.warningLabel" :label="row.warningLabel" />
          </span>
          <template v-if="!row.group.enabled">
            <span class="group-row__state text-small">{{ t('popup_off') }}</span>
          </template>
          <template v-else-if="!row.status.activeDay">
            <span class="group-row__state text-small">{{ t('popup_notToday') }}</span>
          </template>
          <template v-else>
            <span class="mono group-row__time">{{ formatTimer(row.status.remainingSeconds) }}</span>
            <ProgressBar
              class="group-row__bar"
              :used="row.status.usedSeconds"
              :total="row.status.budgetSeconds"
              :remaining="row.status.remainingSeconds"
              :label="row.name"
            />
          </template>
        </li>
      </ul>
      <!-- No group yet: just a pointer to the settings (the footer button), no creation from the popup. -->
      <p v-else class="text-small text-muted" data-testid="popup-empty">{{ t('popup_empty') }}</p>
    </section>

    <footer class="popup__footer">
      <button type="button" class="btn" data-testid="popup-open-settings" @click="openSettings">
        <AppIcon name="settings" />{{ t('popup_settings') }}
      </button>
    </footer>
  </div>
</template>

<style scoped>
.popup {
  width: 360px;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-4) 0;
  /* No radius on the page itself: Chrome popups are square. Inner elements keep theirs. */
  border: var(--border);
  background: var(--color-bg);
}

/* Firefox for Android: the popup is a full page. */
@media (hover: none) and (pointer: coarse) {
  .popup {
    width: auto;
    min-height: 100vh;
    min-height: 100dvh;
    border: none;
    padding: max(var(--space-4), env(safe-area-inset-top)) max(var(--space-4), env(safe-area-inset-right)) 0
      max(var(--space-4), env(safe-area-inset-left));
  }
}

.popup__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.popup__title {
  font-size: 17px;
  line-height: 26px;
  font-weight: 800;
}

.groups .section-title {
  font-size: 15px;
  line-height: 22px;
}

.current {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.current__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}

.current__host {
  font-weight: 700;
  overflow-wrap: anywhere;
}

.current__chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-1);
}

.current__line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
}

.current__add {
  align-self: flex-start;
}

.add-list,
.groups__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.add-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-1);
}

.add-list__item {
  width: 100%;
  justify-content: space-between;
}

.add-list__name {
  overflow: hidden;
  text-overflow: ellipsis;
}

.groups {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.groups__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.group-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 88px;
  align-items: center;
  gap: var(--space-3);
  min-height: 28px;
}

.group-row__name {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  font-weight: 600;
}

.group-row__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.group-row--off .group-row__name {
  color: var(--color-ink-muted);
}

.group-row__state {
  grid-column: 2 / 4;
  color: var(--color-ink-muted);
  text-align: right;
}

.group-row__time {
  text-align: right;
}

.popup__footer {
  position: sticky;
  bottom: 0;
  display: flex;
  gap: var(--space-3);
  padding: var(--space-3) 0 var(--space-4);
  padding-bottom: max(var(--space-4), env(safe-area-inset-bottom));
  background: var(--color-bg);
}

.popup__footer .btn {
  flex: 1;
}
</style>
