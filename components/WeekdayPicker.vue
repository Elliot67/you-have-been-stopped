<script lang="ts" setup>
import { computed } from 'vue';
import { t, uiLanguage } from '@/utils/i18n';
import type { Weekdays } from '@/utils/types';
import { firstDayOfWeek, weekOrder } from '@/utils/week';

/**
 * Seven toggles with localized narrow labels, starting on the first day of the week of the browser's region
 * (Monday in France, Sunday in the US). The model stays Sunday-first (`Date#getDay()` indexes), whatever the order.
 */
defineOptions({ inheritAttrs: false });
const props = defineProps<{ testIdPrefix?: string }>();
const days = defineModel<Weekdays>({ required: true });

const labels = computed(() => {
  const lang = uiLanguage();
  const narrow = new Intl.DateTimeFormat(lang, { weekday: 'narrow' });
  const long = new Intl.DateTimeFormat(lang, { weekday: 'long' });
  // 2023-01-01 was a Sunday.
  return weekOrder(firstDayOfWeek(navigator.language || lang)).map((index) => {
    const date = new Date(2023, 0, 1 + index);
    return { index, short: narrow.format(date), long: long.format(date) };
  });
});

/** Plain-language summary under the days, so the default (every day) reads clearly. */
const summary = computed(() => {
  const selected = labels.value.filter((label) => days.value[label.index]);
  if (selected.length === 7) return t('options_daysEvery');
  if (selected.length === 0) return t('options_daysNone');
  return t('options_daysSome', selected.map((label) => label.long).join(', '));
});

const allSelected = computed(() => days.value.every(Boolean));

function selectAll() {
  days.value = [true, true, true, true, true, true, true];
}

function toggle(index: number) {
  const next = [...days.value] as Weekdays;
  next[index] = !next[index];
  days.value = next;
}
</script>

<template>
  <div class="weekday-picker">
    <div class="weekday-picker__row">
      <div class="weekdays" role="group" v-bind="$attrs">
        <button
          v-for="label in labels"
          :key="label.index"
          type="button"
          class="weekday"
          :aria-pressed="days[label.index] ? 'true' : 'false'"
          :aria-label="label.long"
          :title="label.long"
          :data-testid="props.testIdPrefix ? `${props.testIdPrefix}${label.index}` : undefined"
          @click="toggle(label.index)"
        >
          {{ label.short }}
        </button>
      </div>
      <button
        type="button"
        class="btn btn--small"
        :disabled="allSelected"
        :data-testid="props.testIdPrefix ? `${props.testIdPrefix}all` : undefined"
        @click="selectAll"
      >
        {{ t('options_everyDay') }}
      </button>
    </div>
    <p class="field__help" aria-live="polite">{{ summary }}</p>
  </div>
</template>

<style scoped>
.weekday-picker {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.weekday-picker__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

/* Separate day tiles: active days filled in green with a solid outline, others dashed and muted. */
.weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 40px));
  gap: var(--space-1);
  min-width: 0;
}

.weekday {
  width: 100%;
  height: 40px;
  padding: 0;
  border: 2px dashed var(--color-ink-muted);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-ink-muted);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.weekday[aria-pressed='true'] {
  border: var(--border);
  background: var(--color-green);
  color: var(--color-on-color);
  font-weight: 800;
  box-shadow: var(--shadow-sm);
}

@media (pointer: coarse) {
  .weekdays {
    grid-template-columns: repeat(7, minmax(0, 44px));
  }
  .weekday {
    height: 44px;
  }
}
</style>
