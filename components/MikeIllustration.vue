<script lang="ts" setup>
import { computed } from 'vue';
import notice from '@/assets/media/mike/mike-notice.avif';
import sleep from '@/assets/media/mike/mike-sleep.avif';
import stop from '@/assets/media/mike/mike-stop.avif';
import watch from '@/assets/media/mike/mike-watch.avif';

/**
 * Mike, the mascot: a decorative illustration (empty alt, hidden from assistive technologies).
 * Extension pages only: the blocking screen inlines its own image (see entrypoints/content/Overlay.vue).
 */
const props = defineProps<{
  pose: 'watch' | 'notice' | 'sleep' | 'stop';
  /** Displayed size in px (the images are square). Omitted: fills the width of its container. */
  size?: number;
}>();

const sources = { notice, sleep, stop, watch };
const src = computed(() => sources[props.pose]);
</script>

<template>
  <img
    class="mike"
    :class="{ 'mike--fluid': size === undefined }"
    :src="src"
    alt=""
    aria-hidden="true"
    :width="size ?? 1024"
    :height="size ?? 1024"
    decoding="async"
    draggable="false"
  />
</template>

<style scoped>
.mike {
  display: block;
  flex: none;
  user-select: none;
}

.mike--fluid {
  width: 100%;
  height: auto;
}
</style>
