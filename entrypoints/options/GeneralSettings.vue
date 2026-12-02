<script lang="ts" setup>
import { computed, ref } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import SwitchToggle from '@/components/SwitchToggle.vue';
import { formatDuration } from '@/utils/format';
import { t, type MessageKey } from '@/utils/i18n';
import { MAX_BYPASS_DURATIONS, MAX_BYPASS_SECONDS, normalizeBypassDurations } from '@/utils/import-export';
import type { Settings, TimerCorner } from '@/utils/types';

const props = defineProps<{ settings: Settings }>();
const emit = defineEmits<{ update: [patch: Partial<Settings>] }>();

const cornerKeys: Record<TimerCorner, MessageKey> = {
  'top-left': 'options_cornerTopLeft',
  'top-right': 'options_cornerTopRight',
  'bottom-right': 'options_cornerBottomRight',
  'bottom-left': 'options_cornerBottomLeft',
};
// Laid out like the screen: top row = top corners, bottom row = bottom corners (works at any width).
const cornerGrid: TimerCorner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

const timerCorner = computed({
  get: () => props.settings.timerCorner,
  set: (timerCorner) => emit('update', { timerCorner }),
});

// --- Bypass durations: 0 to 5 chips with remove, plus an always visible "add" row (one click, no extra step). ---

const durations = computed(() => props.settings.bypassDurationsSeconds);
const full = computed(() => durations.value.length >= MAX_BYPASS_DURATIONS);
const newValue = ref<number | ''>('');
const newUnit = ref<'seconds' | 'minutes'>('minutes');
const addError = ref(false);

function removeDuration(seconds: number) {
  emit('update', { bypassDurationsSeconds: durations.value.filter((d) => d !== seconds) });
}

function addDuration() {
  if (full.value) return;
  const value = Number(newValue.value);
  const seconds = Math.round(newUnit.value === 'minutes' ? value * 60 : value);
  const next = newValue.value === '' ? undefined : normalizeBypassDurations([...durations.value, seconds]);
  if (!next || seconds < 1 || seconds > MAX_BYPASS_SECONDS) {
    addError.value = true;
    return;
  }
  addError.value = false;
  newValue.value = '';
  emit('update', { bypassDurationsSeconds: next });
}

const helpText = computed(() => {
  if (addError.value) return t('options_durationInvalid');
  if (durations.value.length === 0) return t('options_noDurations');
  if (full.value) return t('options_durationsFull', MAX_BYPASS_DURATIONS);
  return t('options_bypassDurationsHelp');
});
</script>

<template>
  <section class="section" aria-labelledby="options-general-title">
    <h2 id="options-general-title" class="section-title">{{ t('options_general') }}</h2>
    <div class="card card--roomy settings">
      <div class="row">
        <div class="row__text">
          <span
            id="options-subdomains-label"
            class="field__label"
            :class="{ 'switch-label--off': !settings.matchAllSubdomains }"
            >{{ t('options_matchAllSubdomains') }}</span
          >
          <span
            id="options-subdomains-help"
            class="field__help"
            :class="{ 'switch-help--on': settings.matchAllSubdomains }"
            >{{ t('options_matchAllSubdomainsHelp') }}</span
          >
        </div>
        <SwitchToggle
          :model-value="settings.matchAllSubdomains"
          aria-labelledby="options-subdomains-label"
          aria-describedby="options-subdomains-help"
          data-testid="options-match-all-subdomains"
          @update:model-value="emit('update', { matchAllSubdomains: $event })"
        />
      </div>

      <div class="field" role="group" aria-labelledby="options-bypass-label">
        <div class="durations__header">
          <span id="options-bypass-label" class="field__label">{{ t('options_bypassDurations') }}</span>
          <span class="text-small text-muted mono">{{ durations.length }} / {{ MAX_BYPASS_DURATIONS }}</span>
        </div>
        <ul v-if="durations.length > 0" class="durations">
          <li v-for="seconds in durations" :key="seconds" class="duration-chip">
            <span class="mono">+{{ formatDuration(seconds) }}</span>
            <button
              type="button"
              class="duration-chip__remove"
              :aria-label="t('options_removeDuration', formatDuration(seconds))"
              :title="t('options_removeDuration', formatDuration(seconds))"
              :data-testid="`options-bypass-remove-${seconds}`"
              @click="removeDuration(seconds)"
            >
              <AppIcon name="x" :size="14" />
            </button>
          </li>
        </ul>
        <form v-if="!full" class="add-duration" novalidate @submit.prevent="addDuration">
          <div class="add-duration__field" :class="{ 'add-duration__field--invalid': addError }">
            <label class="visually-hidden" for="options-bypass-value">{{ t('options_newDuration') }}</label>
            <input
              id="options-bypass-value"
              v-model="newValue"
              class="add-duration__value mono"
              type="number"
              inputmode="numeric"
              min="1"
              step="1"
              placeholder="5"
              :aria-invalid="addError ? 'true' : undefined"
              aria-describedby="options-bypass-help"
              data-testid="options-bypass-value"
              @input="addError = false"
            />
            <div class="add-duration__units" role="group" :aria-label="t('options_durationUnit')">
              <button
                v-for="unit in ['seconds', 'minutes'] as const"
                :key="unit"
                type="button"
                :aria-pressed="newUnit === unit"
                :data-testid="`options-bypass-unit-${unit}`"
                @click="newUnit = unit"
              >
                {{ unit === 'seconds' ? t('options_unitSecondsShort') : t('options_unitMinutesShort') }}
              </button>
            </div>
          </div>
          <button type="submit" class="btn" data-testid="options-bypass-add">
            <AppIcon name="plus" :size="16" />{{ t('options_addDuration') }}
          </button>
        </form>
        <p id="options-bypass-help" class="field__help" :class="{ 'add-duration__error': addError }" role="status">
          {{ helpText }}
        </p>
      </div>

      <div class="row">
        <div class="row__text">
          <span id="options-timer-label" class="field__label" :class="{ 'switch-label--off': !settings.showTimer }">{{
            t('options_showTimer')
          }}</span>
          <span id="options-timer-help" class="field__help" :class="{ 'switch-help--on': settings.showTimer }">{{
            t('options_showTimerHelp')
          }}</span>
        </div>
        <SwitchToggle
          :model-value="settings.showTimer"
          aria-labelledby="options-timer-label"
          aria-describedby="options-timer-help"
          data-testid="options-show-timer"
          @update:model-value="emit('update', { showTimer: $event })"
        />
      </div>

      <div class="field">
        <span id="options-corner-label" class="field__label">{{ t('options_timerCorner') }}</span>
        <div class="corner-grid" role="group" aria-labelledby="options-corner-label">
          <button
            v-for="corner in cornerGrid"
            :key="corner"
            type="button"
            class="corner-grid__option"
            :aria-pressed="timerCorner === corner"
            :data-testid="`options-timer-corner-${corner}`"
            @click="timerCorner = corner"
          >
            <span class="corner-glyph" :class="`corner-glyph--${corner}`" aria-hidden="true" />
            <span>{{ t(cornerKeys[corner]) }}</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.settings {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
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

.durations__header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
}

.durations {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: var(--space-1) 0 var(--space-2);
  padding: 0;
  list-style: none;
}

.duration-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  height: 32px;
  padding: 0 var(--space-1) 0 var(--space-3);
  border: var(--border);
  border-radius: var(--radius-pill);
  /* Very light grey: existing durations read apart from the white add field below. */
  background: var(--color-muted);
  font-size: 13px;
}

.duration-chip__remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: none;
  color: var(--color-ink);
  cursor: pointer;
}

.duration-chip__remove:hover {
  background: var(--color-surface);
}

/* Add row: the value and its unit share one outline, the button sits next to it, all exactly 40 px high. */
.add-duration {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: var(--space-3);
}

.add-duration__field {
  display: flex;
  height: 40px;
  border: var(--border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  overflow: hidden;
}

.add-duration__field:focus-within {
  box-shadow: var(--shadow-sm);
}

.add-duration__field--invalid {
  border-color: var(--color-warning);
}

.add-duration__value {
  width: 56px;
  -moz-appearance: textfield;
  appearance: textfield;
  min-width: 0;
  padding: 0 var(--space-3);
  border: none;
  background: none;
  color: var(--color-ink);
  font-size: 15px;
  text-align: right;
}

.add-duration__value::-webkit-inner-spin-button,
.add-duration__value::-webkit-outer-spin-button {
  margin: 0;
  -webkit-appearance: none;
}

.add-duration__value:focus-visible {
  outline: none;
}

.add-duration__value::placeholder {
  color: var(--color-ink-muted);
  font-weight: 400;
}

.add-duration__units {
  display: flex;
  border-left: var(--border);
}

.add-duration__units > button {
  min-width: 44px;
  padding: 0 var(--space-3);
  border: none;
  background: var(--color-surface);
  color: var(--color-ink);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.add-duration__units > button + button {
  border-left: var(--border);
}

.add-duration__units > button[aria-pressed='true'] {
  background: var(--color-invert-bg);
  color: var(--color-invert-ink);
}

.add-duration__units > button:focus-visible {
  outline: var(--focus-ring);
  outline-offset: -4px;
}

.add-duration__error {
  color: var(--color-ink);
  font-weight: 600;
}

@media (pointer: coarse) {
  .add-duration__field {
    height: 44px;
  }
  .duration-chip {
    height: 44px;
  }
  .duration-chip__remove {
    width: 36px;
    height: 36px;
  }
}

.corner-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  max-width: 420px;
  border: var(--border);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: var(--color-surface);
}

.corner-grid__option {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: var(--space-2) var(--space-3);
  border: none;
  background: var(--color-surface);
  color: var(--color-ink);
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.corner-grid__option:nth-child(odd) {
  border-right: var(--border);
}

.corner-grid__option:nth-child(-n + 2) {
  border-bottom: var(--border);
}

.corner-grid__option[aria-pressed='true'] {
  background: var(--color-invert-bg);
  color: var(--color-invert-ink);
}

.corner-grid__option:focus-visible {
  outline-offset: -4px;
}

/* A tiny screen with the chosen corner filled. */
.corner-glyph {
  position: relative;
  flex: none;
  width: 20px;
  height: 14px;
  border: 2px solid currentColor;
  border-radius: 3px;
}

.corner-glyph::after {
  content: '';
  position: absolute;
  width: 6px;
  height: 4px;
  border-radius: 1px;
  background: currentColor;
}

.corner-glyph--top-left::after {
  top: 1px;
  left: 1px;
}

.corner-glyph--top-right::after {
  top: 1px;
  right: 1px;
}

.corner-glyph--bottom-left::after {
  bottom: 1px;
  left: 1px;
}

.corner-glyph--bottom-right::after {
  bottom: 1px;
  right: 1px;
}
</style>
