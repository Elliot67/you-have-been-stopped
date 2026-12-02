<script lang="ts" setup>
/**
 * 16 px warning (orange) circle with "!" and an ink outline (so it stays visible on any background).
 * With `label` (e.g. the list of warnings) it is an image with that accessible name and tooltip; without, decorative.
 */
defineProps<{ label?: string }>();
</script>

<template>
  <span v-if="label" class="warning-indicator" role="img" :aria-label="label" :title="label">!</span>
  <span v-else class="warning-indicator" aria-hidden="true">!</span>
</template>

<style scoped>
.warning-indicator {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 16px;
  border: var(--border);
  border-radius: var(--radius-round);
  background: var(--color-warning);
  color: var(--color-on-warning);
  font-size: 11px;
  line-height: 1;
  font-weight: 800;
}
</style>
