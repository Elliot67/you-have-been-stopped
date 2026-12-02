<script lang="ts" setup>
import { computed } from 'vue';

/** Progress bar: ink fill, warning (orange) fill under 1 minute left. */
const props = defineProps<{ used: number; total: number; remaining: number; label?: string }>();

const percent = computed(() => (props.total <= 0 ? 100 : Math.min(100, Math.max(0, (props.used / props.total) * 100))));
const warning = computed(() => props.remaining > 0 && props.remaining < 60);
</script>

<template>
  <div
    class="progress"
    role="progressbar"
    :aria-valuenow="Math.round(percent)"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="label"
  >
    <div class="progress__fill" :class="{ 'progress__fill--warning': warning }" :style="{ width: `${percent}%` }" />
  </div>
</template>

<style scoped>
.progress {
  height: 12px;
  border: var(--border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  overflow: hidden;
}

.progress__fill {
  height: 100%;
  background: var(--color-ink);
}

.progress__fill--warning {
  background: var(--color-warning);
  border-right: var(--border);
}
</style>
