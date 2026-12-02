<script lang="ts" setup>
import { useId } from 'vue';

/** Decorative wavy line under page headers (title color, repeated, never stretched). */
const id = useId();
</script>

<template>
  <svg class="wavy-separator" width="100%" height="12" aria-hidden="true" focusable="false">
    <defs>
      <pattern :id="`wave-${id}`" width="24" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 6 Q6 1 12 6 T24 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
      </pattern>
    </defs>
    <rect width="100%" height="12" :fill="`url(#wave-${id})`" />
  </svg>
</template>

<style scoped>
.wavy-separator {
  display: block;
  color: var(--color-sky);
}
</style>
