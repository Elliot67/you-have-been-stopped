<script lang="ts" setup>
import { ref } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import WarningIndicator from '@/components/WarningIndicator.vue';
import { t, type MessageKey } from '@/utils/i18n';
import { buildExport, exportFileName, parseImport, type ImportError } from '@/utils/import-export';
import { groupsItem, settingsItem } from '@/utils/storage';
import type { Group, Settings } from '@/utils/types';

const props = defineProps<{ groups: Group[]; settings: Settings }>();

// --- Export: Blob + <a download> (browser.downloads does not exist on Firefox Android) ---

function exportData() {
  const json = JSON.stringify(buildExport(props.groups, props.settings), null, 2);
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = exportFileName(new Date());
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --- Import: file input, parse, validate, preview counts, inline confirm, then replace ---

const pending = ref<{ fileName: string; groups: Group[]; settings: Settings } | null>(null);
const error = ref<ImportError | 'read' | null>(null);
const done = ref(false);
const fileInput = ref<HTMLInputElement>();

async function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = ''; // allow choosing the same file again
  if (!file) return;
  pending.value = null;
  error.value = null;
  done.value = false;
  let text: string;
  try {
    text = await file.text();
  } catch {
    error.value = 'read';
    return;
  }
  const result = parseImport(text);
  if (!result.ok) {
    error.value = result.error;
    return;
  }
  pending.value = { fileName: file.name, groups: result.groups, settings: result.settings };
}

function cancelImport() {
  pending.value = null;
  fileInput.value?.focus();
}

async function confirmImport() {
  if (!pending.value) return;
  const { groups, settings } = pending.value;
  // The background removes the usage of groups that no longer exist.
  await groupsItem.setValue(groups);
  await settingsItem.setValue(settings);
  pending.value = null;
  done.value = true;
}

const errorKeys: Record<ImportError | 'read', MessageKey> = {
  read: 'options_importErrorRead',
  invalidJson: 'options_importErrorInvalidJson',
  notAnExport: 'options_importErrorNotAnExport',
  newerVersion: 'options_importErrorNewerVersion',
  invalidGroups: 'options_importErrorInvalidGroups',
  invalidSettings: 'options_importErrorInvalidSettings',
};
</script>

<template>
  <section class="section" aria-labelledby="options-data-title">
    <h2 id="options-data-title" class="section-title">{{ t('options_data') }}</h2>
    <div class="card card--roomy data">
      <p class="field__help">{{ t('options_dataHelp') }}</p>
      <div class="data__actions">
        <button type="button" class="btn btn--secondary" data-testid="options-export" @click="exportData">
          <AppIcon name="upload" :size="16" />{{ t('options_export') }}
        </button>
        <label class="btn btn--secondary import">
          <AppIcon name="download" :size="16" />{{ t('options_import') }}
          <input
            ref="fileInput"
            class="visually-hidden"
            type="file"
            data-testid="options-import"
            @change="onFileChange"
          />
        </label>
      </div>

      <div v-if="error" class="banner" role="alert" data-testid="options-import-error">
        <WarningIndicator />
        <p class="banner__text">{{ t(errorKeys[error]) }}</p>
      </div>

      <div v-if="pending" class="preview" data-testid="options-import-preview">
        <p class="preview__file mono text-small">{{ pending.fileName }}</p>
        <dl class="preview__counts text-small">
          <dt>{{ t('options_importFileGroups') }}</dt>
          <dd class="mono">{{ pending.groups.length }}</dd>
          <dt>{{ t('options_importCurrentGroups') }}</dt>
          <dd class="mono">{{ groups.length }}</dd>
        </dl>
        <p class="text-small">{{ t('options_importWarning') }}</p>
        <div class="preview__actions">
          <span class="preview__question">{{ t('common_areYouSure') }}</span>
          <button type="button" class="btn btn--ghost" @click="cancelImport">{{ t('common_cancel') }}</button>
          <button
            type="button"
            class="btn btn--destructive"
            data-testid="options-import-confirm"
            @click="confirmImport"
          >
            {{ t('options_importConfirm') }}
          </button>
        </div>
      </div>

      <p v-if="done" class="text-small data__done" role="status" data-testid="options-import-done">
        {{ t('options_importDone') }}
      </p>
    </div>
  </section>
</template>

<style scoped>
.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.data {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.data__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.import:focus-within {
  outline: var(--focus-ring);
  outline-offset: 2px;
}

.preview {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-muted);
}

.preview__file {
  overflow-wrap: anywhere;
}

.preview__counts {
  display: grid;
  grid-template-columns: auto auto;
  justify-content: start;
  column-gap: var(--space-4);
  row-gap: var(--space-1);
  margin: 0;
}

.preview__counts dd {
  margin: 0;
}

.preview__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.preview__question {
  font-weight: 600;
}

.data__done {
  font-weight: 600;
}
</style>
