<script lang="ts" setup>
import { ref, watch } from 'vue';
import { splitMinutes } from '@/utils/format';

/**
 * Budget input: hours (0-168) and minutes (0-59) side by side, each with a suffix block.
 * The model is the total in minutes. Out-of-range values are clamped; an empty field counts as 0.
 */
const props = defineProps<{
  hoursLabel: string;
  minutesLabel: string;
  hoursTestId?: string;
  minutesTestId?: string;
  describedby?: string;
}>();
const total = defineModel<number>({ required: true });

const MAX_HOURS = 168;
// v-model casts number inputs to numbers, an empty field stays ''.
const hoursText = ref<string | number>('');
const minutesText = ref<string | number>('');

// Follow external changes without rewriting what is being typed (e.g. an empty field while editing).
watch(total, (value) => {
  const { hours, minutes } = splitMinutes(value);
  if (parse(hoursText.value, MAX_HOURS) !== hours) hoursText.value = String(hours);
  if (parse(minutesText.value, 59) !== minutes) minutesText.value = String(minutes);
});
normalize();

function parse(text: string | number, max: number): number {
  const value = Math.floor(Number(text));
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(max, value);
}

watch([hoursText, minutesText], () => {
  total.value = parse(hoursText.value, MAX_HOURS) * 60 + parse(minutesText.value, 59);
});

/** On blur, show the value actually used. */
function normalize() {
  const { hours, minutes } = splitMinutes(total.value);
  hoursText.value = String(hours);
  minutesText.value = String(minutes);
}
</script>

<template>
  <div class="duration">
    <label class="duration__part">
      <span class="visually-hidden">{{ props.hoursLabel }}</span>
      <input
        v-model="hoursText"
        class="duration__input mono"
        type="number"
        inputmode="numeric"
        min="0"
        :max="MAX_HOURS"
        step="1"
        :aria-describedby="props.describedby"
        :data-testid="props.hoursTestId"
        @blur="normalize"
      />
      <span class="duration__suffix" aria-hidden="true">h</span>
    </label>
    <label class="duration__part">
      <span class="visually-hidden">{{ props.minutesLabel }}</span>
      <input
        v-model="minutesText"
        class="duration__input mono"
        type="number"
        inputmode="numeric"
        min="0"
        max="59"
        step="1"
        :aria-describedby="props.describedby"
        :data-testid="props.minutesTestId"
        @blur="normalize"
      />
      <span class="duration__suffix" aria-hidden="true">min</span>
    </label>
  </div>
</template>

<style scoped>
.duration {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.duration__part {
  display: inline-flex;
  align-items: stretch;
  border: var(--border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  overflow: hidden;
}

.duration__part:focus-within {
  box-shadow: var(--shadow-sm);
  outline: var(--focus-ring);
  outline-offset: 2px;
}

.duration__input {
  width: 72px;
  min-height: 40px;
  padding: 0 var(--space-3);
  border: none;
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: 15px;
  text-align: right;
}

.duration__input:focus {
  outline: none;
}

.duration__suffix {
  display: inline-flex;
  align-items: center;
  min-width: 44px;
  justify-content: center;
  padding: 0 var(--space-2);
  border-left: var(--border);
  background: var(--color-muted);
  font-size: 13px;
  font-weight: 600;
}

@media (pointer: coarse) {
  .duration__input {
    min-height: 44px;
  }
}
</style>
