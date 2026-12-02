<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import { browser } from 'wxt/browser';
import { useGroups, useMissingHostAccess, useSettings } from '@/composables/storage';
import { t } from '@/utils/i18n';
import { groupsItem, getSettings, settingsItem } from '@/utils/storage';
import { DEFAULT_SETTINGS, createGroup, type Group, type Settings } from '@/utils/types';
import WavySeparator from '@/components/WavySeparator.vue';
import DataSection from './DataSection.vue';
import GeneralSettings from './GeneralSettings.vue';
import GroupForm from './GroupForm.vue';
import GroupList from './GroupList.vue';

const { value: groups, ready: groupsReady } = useGroups();
const { value: storedSettings, ready: settingsReady } = useSettings();
const { value: missingHostAccess } = useMissingHostAccess();

const settings = computed<Settings>(() => ({ ...DEFAULT_SETTINGS, ...storedSettings.value }));
const loaded = ref(false);
// Avoid flashing the empty state and default settings before storage is read.
Promise.all([groupsReady, settingsReady]).then(() => (loaded.value = true));

// --- Group edit form (replaces the whole page content, same page) ---

const editing = ref<{ group: Group; isNew: boolean } | null>(null);

function openForm(group: Group, isNew: boolean) {
  editing.value = { group: { ...group, activeDays: [...group.activeDays] }, isNew };
  window.scrollTo(0, 0);
}

function newGroup(site?: string) {
  openForm(createGroup(site ? { sites: site } : {}), true);
}

function editGroup(id: string) {
  const group = groups.value.find((g) => g.id === id);
  if (group) openForm(group, false);
}

async function closeForm() {
  const editedId = editing.value?.isNew ? undefined : editing.value?.group.id;
  editing.value = null;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  await nextTick();
  window.scrollTo(0, 0);
  // Give focus back to the edited group, or to the page title.
  const target = editedId
    ? document.querySelector<HTMLElement>(`[data-testid="options-group-edit-${editedId}"]`)
    : document.getElementById('options-title');
  target?.focus();
}

// All writes run one after another, each on the latest stored value (no lost update between quick clicks).
let writes: Promise<unknown> = Promise.resolve();
function queueWrite(task: () => Promise<void>): Promise<void> {
  const run = writes.then(task);
  writes = run.catch((error: unknown) => console.error('[options]', error));
  return run;
}

/**
 * Applies only the fields changed in the form onto the latest stored group, so a change made elsewhere
 * meanwhile (another tab, the popup "Add to group", the list switch) is kept. A group deleted elsewhere stays deleted.
 */
async function saveGroup(draft: Group) {
  const edit = editing.value;
  await queueWrite(async () => {
    const current = await groupsItem.getValue();
    const stored = current.find((g) => g.id === draft.id);
    if (!stored) {
      if (edit?.isNew) await groupsItem.setValue([...current, draft]);
      return;
    }
    const merged: Record<string, unknown> = { ...stored };
    for (const key of Object.keys(draft) as (keyof Group)[]) {
      if (!edit || JSON.stringify(draft[key]) !== JSON.stringify(edit.group[key])) merged[key] = draft[key];
    }
    await groupsItem.setValue(current.map((g) => (g.id === draft.id ? (merged as unknown as Group) : g)));
  });
  await closeForm();
}

async function deleteGroup(id: string) {
  await queueWrite(async () => {
    const current = await groupsItem.getValue();
    await groupsItem.setValue(current.filter((g) => g.id !== id));
  });
  await closeForm();
}

function toggleGroup(id: string, enabled: boolean) {
  return queueWrite(async () => {
    const current = await groupsItem.getValue();
    await groupsItem.setValue(current.map((g) => (g.id === id ? { ...g, enabled } : g)));
  });
}

function updateSettings(patch: Partial<Settings>) {
  return queueWrite(async () => settingsItem.setValue({ ...(await getSettings()), ...patch }));
}

// --- Deep link from the popup: #new or #new?site=<urlencoded host> ---

function handleHash() {
  const hash = location.hash.slice(1);
  const [route, query = ''] = hash.split('?');
  if (route !== 'new') return;
  const site = new URLSearchParams(query).get('site')?.trim();
  newGroup(site || undefined);
}

handleHash();
window.addEventListener('hashchange', handleHash);
onBeforeUnmount(() => window.removeEventListener('hashchange', handleHash));

// --- Firefox host access ---

const accessGranted = ref(false);
const showAccessBanner = computed(() => missingHostAccess.value && !accessGranted.value);

async function grantAccess() {
  try {
    accessGranted.value = await browser.permissions.request({ origins: ['<all_urls>'] });
  } catch {
    accessGranted.value = false;
  }
}
</script>

<template>
  <main class="page">
    <div v-if="showAccessBanner" class="banner" role="status">
      <span class="page__banner-mark" aria-hidden="true">!</span>
      <p class="page__banner-text">{{ t('options_accessMissing') }}</p>
      <button type="button" class="btn btn--secondary btn--small" @click="grantAccess">
        {{ t('options_grantAccess') }}
      </button>
    </div>

    <GroupForm
      v-if="editing"
      :key="editing.group.id"
      :group="editing.group"
      :is-new="editing.isNew"
      :match-all-subdomains="settings.matchAllSubdomains"
      @save="saveGroup"
      @cancel="closeForm"
      @delete="deleteGroup"
    />

    <template v-else-if="loaded">
      <header class="page__header">
        <h1 id="options-title" tabindex="-1">
          {{ t('options_pageTitle') }}
        </h1>
        <WavySeparator />
      </header>

      <GroupList
        :groups="groups"
        :match-all-subdomains="settings.matchAllSubdomains"
        @new="newGroup()"
        @edit="editGroup"
        @toggle="toggleGroup"
      />

      <GeneralSettings :settings="settings" @update="updateSettings" />

      <DataSection :groups="groups" :settings="settings" />
    </template>
  </main>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: var(--space-7);
  max-width: 720px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-4) var(--space-7);
}

.page > h1 {
  margin-bottom: calc(var(--space-6) - var(--space-7));
}

.page > h1:focus {
  outline: none;
}

.page__banner-mark {
  font-weight: 800;
}

.page__banner-text {
  flex: 1 1 240px;
}
</style>
