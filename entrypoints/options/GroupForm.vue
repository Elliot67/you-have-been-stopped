<script lang="ts" setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import WavySeparator from '@/components/WavySeparator.vue';
import DurationInput from '@/components/DurationInput.vue';
import InlineConfirm from '@/components/InlineConfirm.vue';
import SegmentedControl, { type SegmentedOption } from '@/components/SegmentedControl.vue';
import SwitchToggle from '@/components/SwitchToggle.vue';
import WarningIndicator from '@/components/WarningIndicator.vue';
import WeekdayPicker from '@/components/WeekdayPicker.vue';
import { t } from '@/utils/i18n';
import { PERIODS, type BlockMode, type Group } from '@/utils/types';
import { getGroupWarnings, getWarningMessage, type GroupWarningType } from '@/utils/validation';
import SitesEditor from './SitesEditor.vue';

/** Edits a local copy of a group; nothing is written until "Save". */
const props = defineProps<{ group: Group; isNew: boolean; matchAllSubdomains: boolean }>();
const emit = defineEmits<{ save: [group: Group]; cancel: []; delete: [id: string] }>();

const draft = ref<Group>({ ...props.group, activeDays: [...props.group.activeDays] });

const warnings = computed(() => getGroupWarnings(draft.value, props.matchAllSubdomains));

/**
 * Each warning is shown under the field it concerns, the bottom banner only counts them.
 * A field shows its warnings once it is no longer pristine: changed then left, or after a submit (all fields).
 * When editing an existing group, every field is non-pristine from the start.
 */
type WarnedField = 'name' | 'sites' | 'budget' | 'days';
const FIELD_OF: Record<GroupWarningType, WarnedField> = {
  noName: 'name',
  noSites: 'sites',
  invalidLines: 'sites',
  zeroBudget: 'budget',
  budgetCoversPeriod: 'budget',
  noActiveDay: 'days',
};
const dirty: Record<WarnedField, boolean> = { name: false, sites: false, budget: false, days: false };
// Editing an existing group: its data was already entered, so every field starts non-pristine (warnings visible).
const seen = ref<Record<WarnedField, boolean>>({
  name: !props.isNew,
  sites: !props.isNew,
  budget: !props.isNew,
  days: !props.isNew,
});
watch(
  () => draft.value.name,
  () => (dirty.name = true),
);
watch(
  () => draft.value.sites,
  () => (dirty.sites = true),
);
watch(
  () => draft.value.budgetMinutes,
  () => (dirty.budget = true),
);
watch(
  () => draft.value.activeDays,
  () => (dirty.days = true),
  { deep: true },
);

/** Focus left the field (not just moved inside it): a changed field is no longer pristine. */
function leaveField(field: WarnedField, event: FocusEvent) {
  const container = event.currentTarget as HTMLElement;
  if (event.relatedTarget instanceof Node && container.contains(event.relatedTarget)) return;
  if (dirty[field]) seen.value[field] = true;
}

const visibleWarnings = computed(() => warnings.value.filter((warning) => seen.value[FIELD_OF[warning.type]]));
const fieldWarnings = computed(() => {
  const byField: Record<WarnedField, string[]> = { name: [], sites: [], budget: [], days: [] };
  for (const warning of visibleWarnings.value) byField[FIELD_OF[warning.type]].push(getWarningMessage(warning));
  return byField;
});
const warningSummary = computed(() =>
  visibleWarnings.value.length === 1
    ? t('options_warningsOne')
    : t('options_warningsMany', visibleWarnings.value.length),
);
const invalidLines = computed(() => {
  const warning = visibleWarnings.value.find((w) => w.type === 'invalidLines');
  return warning?.type === 'invalidLines' ? warning.lines : [];
});

const blockModeOptions: SegmentedOption<BlockMode>[] = [
  { value: 'overlay', label: t('options_blockModeOverlay'), testId: 'group-mode-overlay' },
  { value: 'grayscale', label: t('options_blockModeGrayscale'), testId: 'group-mode-grayscale' },
  { value: 'page', label: t('options_blockModePage'), testId: 'group-mode-page' },
];
const blockModeHelp = computed(
  () =>
    ({
      overlay: t('options_blockModeOverlayHelp'),
      grayscale: t('options_blockModeGrayscaleHelp'),
      page: t('options_blockModePageHelp'),
    })[draft.value.blockMode],
);

const nameInput = ref<HTMLInputElement>();
const title = ref<HTMLHeadingElement>();
onMounted(() => (props.isNew ? nameInput.value : title.value)?.focus());

const form = ref<HTMLFormElement>();

/**
 * Submit makes every field non-pristine. Warnings never prevent saving, but the first submit that reveals hidden
 * ones stops there so they can be read (focus on the first one); submitting again saves.
 */
async function save() {
  const revealing = warnings.value.some((warning) => !seen.value[FIELD_OF[warning.type]]);
  seen.value = { name: true, sites: true, budget: true, days: true };
  if (revealing) {
    await nextTick();
    form.value?.querySelector<HTMLElement>('.field--warned :is(input, textarea, button)')?.focus();
    return;
  }
  emit('save', { ...draft.value, activeDays: [...draft.value.activeDays] });
}
</script>

<template>
  <section class="form-page" aria-labelledby="group-form-title">
    <div>
      <button type="button" class="btn btn--ghost back" @click="emit('cancel')">
        <AppIcon name="arrow-left" :size="16" />{{ t('options_back') }}
      </button>
    </div>
    <header class="form-header">
      <h1 id="group-form-title" ref="title" tabindex="-1">
        {{ isNew ? t('options_newGroupTitle') : t('options_editGroupTitle') }}
      </h1>
      <WavySeparator />
    </header>

    <form ref="form" class="card card--roomy form" novalidate @submit.prevent="save">
      <div class="field" :class="{ 'field--warned': fieldWarnings.name.length }" @focusout="leaveField('name', $event)">
        <div class="field__label-row">
          <label
            class="field__label"
            :class="{ 'field__label--warning': fieldWarnings.name.length }"
            for="group-name"
            >{{ t('options_name') }}</label
          >
          <WarningIndicator v-if="fieldWarnings.name.length" />
        </div>
        <input
          id="group-name"
          ref="nameInput"
          v-model="draft.name"
          class="input"
          type="text"
          maxlength="100"
          autocomplete="off"
          :placeholder="t('options_namePlaceholder')"
          :aria-describedby="fieldWarnings.name.length ? 'group-name-warnings' : undefined"
          data-testid="group-name"
        />
        <div
          v-if="fieldWarnings.name.length"
          id="group-name-warnings"
          class="field__warnings"
          data-testid="group-warning-name"
        >
          <p v-for="message in fieldWarnings.name" :key="message" class="field__warning">{{ message }}</p>
        </div>
      </div>

      <div class="row">
        <div class="row__text">
          <span id="group-enabled-label" class="field__label" :class="{ 'switch-label--off': !draft.enabled }">{{
            t('options_enabled')
          }}</span>
          <span id="group-enabled-help" class="field__help" :class="{ 'switch-help--on': draft.enabled }">{{
            t('options_enabledHelp')
          }}</span>
        </div>
        <SwitchToggle
          v-model="draft.enabled"
          aria-labelledby="group-enabled-label"
          aria-describedby="group-enabled-help"
          data-testid="group-enabled"
        />
      </div>

      <SitesEditor
        :class="{ 'field--warned': fieldWarnings.sites.length }"
        @focusout="leaveField('sites', $event)"
        id="group-sites"
        v-model="draft.sites"
        :invalid-lines="invalidLines"
        :warnings="fieldWarnings.sites"
      />

      <div
        class="field"
        :class="{ 'field--warned': fieldWarnings.budget.length }"
        role="group"
        aria-labelledby="group-budget-label"
        @focusout="leaveField('budget', $event)"
      >
        <div class="field__label-row">
          <span
            id="group-budget-label"
            class="field__label"
            :class="{ 'field__label--warning': fieldWarnings.budget.length }"
            >{{ t('options_budget') }}</span
          >
          <WarningIndicator v-if="fieldWarnings.budget.length" />
        </div>
        <DurationInput
          v-model="draft.budgetMinutes"
          :hours-label="t('options_hours')"
          :minutes-label="t('options_minutes')"
          hours-test-id="group-budget-hours"
          minutes-test-id="group-budget-minutes"
          :describedby="fieldWarnings.budget.length ? 'group-budget-warnings group-budget-help' : 'group-budget-help'"
        />
        <div
          v-if="fieldWarnings.budget.length"
          id="group-budget-warnings"
          class="field__warnings"
          data-testid="group-warning-budget"
        >
          <p v-for="message in fieldWarnings.budget" :key="message" class="field__warning">{{ message }}</p>
        </div>
        <p id="group-budget-help" class="field__help">{{ t('options_budgetHelp') }}</p>
      </div>

      <div class="field">
        <label class="field__label" for="group-period">{{ t('options_period') }}</label>
        <div class="select field__control">
          <select
            id="group-period"
            v-model="draft.periodSeconds"
            class="input"
            aria-describedby="group-period-help"
            data-testid="group-period"
          >
            <option v-for="period in PERIODS" :key="period" :value="period">{{ t(`period_${period}`) }}</option>
          </select>
          <AppIcon name="chevron-down" :size="16" />
        </div>
        <p id="group-period-help" class="field__help">{{ t(`options_periodHelp_${draft.periodSeconds}`) }}</p>
      </div>

      <div class="field" :class="{ 'field--warned': fieldWarnings.days.length }" @focusout="leaveField('days', $event)">
        <div class="field__label-row">
          <span
            id="group-days-label"
            class="field__label"
            :class="{ 'field__label--warning': fieldWarnings.days.length }"
            >{{ t('options_activeDays') }}</span
          >
          <WarningIndicator v-if="fieldWarnings.days.length" />
        </div>
        <WeekdayPicker
          v-model="draft.activeDays"
          class="field__control"
          test-id-prefix="group-day-"
          aria-labelledby="group-days-label"
          :aria-describedby="fieldWarnings.days.length ? 'group-days-warnings' : undefined"
        />
        <div
          v-if="fieldWarnings.days.length"
          id="group-days-warnings"
          class="field__warnings"
          data-testid="group-warning-days"
        >
          <p v-for="message in fieldWarnings.days" :key="message" class="field__warning">{{ message }}</p>
        </div>
      </div>

      <div class="field">
        <span id="group-mode-label" class="field__label">{{ t('options_blockMode') }}</span>
        <SegmentedControl
          v-model="draft.blockMode"
          class="field__control"
          :options="blockModeOptions"
          aria-labelledby="group-mode-label"
          aria-describedby="group-mode-help"
        />
        <p id="group-mode-help" class="field__help">
          {{ blockModeHelp }}
        </p>
      </div>

      <div v-if="visibleWarnings.length" class="banner" role="status" data-testid="group-warnings">
        <WarningIndicator />
        <p class="banner__text text-small">{{ warningSummary }}</p>
      </div>

      <div class="actions">
        <button type="submit" class="btn btn--primary" data-testid="group-save">{{ t('options_save') }}</button>
        <button type="button" class="btn btn--ghost" data-testid="group-cancel" @click="emit('cancel')">
          {{ t('common_cancel') }}
        </button>
      </div>

      <div v-if="!isNew" class="danger">
        <InlineConfirm
          :label="t('options_deleteGroup')"
          :confirm-label="t('options_delete')"
          destructive
          data-testid="group-delete"
          @confirm="emit('delete', draft.id)"
        >
          <template #icon><AppIcon name="trash" :size="16" /></template>
        </InlineConfirm>
      </div>
    </form>
  </section>
</template>

<style scoped>
.form-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.form-page > h1:focus {
  outline: none;
}

.back {
  margin-left: calc(-1 * var(--space-2));
}

.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.field__control {
  align-self: flex-start;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.row__text {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.danger {
  padding-top: var(--space-5);
  border-top: 2px dashed var(--color-ink-muted);
}
</style>
