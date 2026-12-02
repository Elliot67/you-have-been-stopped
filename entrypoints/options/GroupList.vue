<script lang="ts" setup>
import { computed } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import SwitchToggle from '@/components/SwitchToggle.vue';
import WarningIndicator from '@/components/WarningIndicator.vue';
import { displayGroupName } from '@/utils/display';
import { formatDuration } from '@/utils/format';
import { t } from '@/utils/i18n';
import type { Group } from '@/utils/types';
import { getGroupWarnings, getWarningMessages } from '@/utils/validation';

const props = defineProps<{ groups: Group[]; matchAllSubdomains: boolean }>();
const emit = defineEmits<{ new: []; edit: [id: string]; toggle: [id: string, enabled: boolean] }>();

function budgetLabel(group: Group): string {
  const budget = group.budgetMinutes > 0 ? formatDuration(group.budgetMinutes * 60) : '0 min';
  return t('options_budgetPerPeriod', [budget, t(`periodShort_${group.periodSeconds}`)]);
}

/** Warnings of each group, as one sentence for the indicator (accessible name and tooltip). */
const warnings = computed<Record<string, string>>(() =>
  Object.fromEntries(
    props.groups.map((group) => [
      group.id,
      getWarningMessages(getGroupWarnings(group, props.matchAllSubdomains)).join('. '),
    ]),
  ),
);
</script>

<template>
  <section class="groups" aria-labelledby="options-groups-title">
    <header class="groups__header">
      <h2 id="options-groups-title" class="section-title">{{ t('options_groups') }}</h2>
      <button
        v-if="groups.length > 0"
        type="button"
        class="btn btn--primary"
        data-testid="options-new-group"
        @click="emit('new')"
      >
        <AppIcon name="plus" />{{ t('options_newGroup') }}
      </button>
    </header>

    <div v-if="groups.length === 0" class="empty-state">
      <p>{{ t('options_emptyState') }}</p>
      <button type="button" class="btn btn--primary" data-testid="options-new-group" @click="emit('new')">
        <AppIcon name="plus" />{{ t('options_createFirstGroup') }}
      </button>
    </div>

    <!-- Switch | name (+ warning indicator) over the budget | edit. Toggling only changes colors, never the layout. -->
    <ul v-else class="groups__list">
      <li
        v-for="group in groups"
        :key="group.id"
        class="card group"
        :class="{ 'group--off': !group.enabled }"
        :data-testid="`options-group-${group.id}`"
      >
        <SwitchToggle
          :model-value="group.enabled"
          :aria-labelledby="`options-group-name-${group.id}`"
          :data-testid="`options-group-toggle-${group.id}`"
          @update:model-value="emit('toggle', group.id, $event)"
        />
        <div class="group__main">
          <div class="group__name">
            <span
              :id="`options-group-name-${group.id}`"
              class="group__title"
              :class="{ 'switch-label--off': !group.enabled }"
            >
              {{ displayGroupName(group) }}
            </span>
            <WarningIndicator
              v-if="warnings[group.id]"
              :label="warnings[group.id]"
              :data-testid="`options-group-warnings-${group.id}`"
            />
          </div>
          <span class="group__budget field__help" :class="{ 'switch-help--on': group.enabled }">
            {{ budgetLabel(group) }}
          </span>
        </div>
        <button
          type="button"
          class="btn btn--secondary btn--icon"
          :aria-label="t('options_editGroup', displayGroupName(group))"
          :title="t('options_editGroup', displayGroupName(group))"
          :data-testid="`options-group-edit-${group.id}`"
          @click="emit('edit', group.id)"
        >
          <AppIcon name="pencil" :size="16" />
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.groups {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.groups__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: 40px;
}

.groups__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.group {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-4);
}

.group__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.group__name {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.group__title {
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.group__budget {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Disabled group: dashed outline, no shadow (same language as disabled buttons). Same size as when on. */
.group--off {
  border-style: dashed;
  border-color: var(--color-ink-muted);
  box-shadow: none;
}
</style>
