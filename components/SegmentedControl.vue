<script lang="ts">
export interface SegmentedOption<V> {
  value: V;
  label: string;
  /** Accessible name when `label` is abbreviated. */
  ariaLabel?: string;
  testId?: string;
}
</script>

<script lang="ts" setup generic="T extends string | number">
/** Row of options sharing one outline; the selected one is inverted (never yellow). */
defineProps<{ options: SegmentedOption<T>[] }>();
const model = defineModel<T>({ required: true });
</script>

<template>
  <div class="segmented" role="group">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="model === option.value ? 'true' : 'false'"
      :aria-label="option.ariaLabel"
      :data-testid="option.testId"
      @click="model = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>
