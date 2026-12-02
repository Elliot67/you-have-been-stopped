<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { computeTimerView, msUntilNextTick } from '../../utils/content-logic';
import { t } from '../../utils/i18n';
import { pageState, stateReceivedAt, timerCollapsed } from './store';

const PRESS_ANIMATION_MS = 250;
const FADE_MS = 80;
const MORPH_MS = 260;
/** Ease out with a slight overshoot ("back" curve): a small bounce at the end of the morph. */
const MORPH_EASING = 'cubic-bezier(0.34, 1.4, 0.64, 1)';

const now = ref(performance.now());
const view = computed(() =>
  pageState.value ? computeTimerView(pageState.value, now.value - stateReceivedAt.value) : null,
);
const corner = computed(() => pageState.value?.timerCorner ?? 'top-left');
/** Collapsed: the dot blinks slowly while time is running out (counting), so the user knows it still runs. */
const dotBlinking = computed(
  () =>
    !!pageState.value?.counting && !!view.value && view.value.variant !== 'paused' && view.value.variant !== 'expired',
);
const label = computed(() => {
  const current = view.value;
  if (!current) return '';
  if (timerCollapsed.value) return t('content_timerShow');
  if (current.variant === 'expired') return t('content_timerExpired');
  const main = t(current.bypass ? 'content_timerExtraLeft' : 'content_timerLeft', current.text);
  return current.variant === 'paused' ? `${main} (${t('content_timerPaused')})` : main;
});

// Local interpolation: one tick each time the displayed second changes, only while counting.
let tickTimer: number | undefined;
function tick() {
  window.clearTimeout(tickTimer);
  now.value = performance.now();
  const current = view.value;
  if (!pageState.value?.counting || !current || current.variant === 'expired' || current.seconds <= 0) return;
  tickTimer = window.setTimeout(tick, msUntilNextTick(current.seconds));
}
watch([pageState, stateReceivedAt], tick, { immediate: true });

// One short press animation when entering the warning state (disabled under reduced motion in CSS).
const pressing = ref(false);
watch(
  () => view.value?.variant,
  (variant, previous) => {
    if (variant !== 'warning' || previous === undefined || previous === 'warning') return;
    pressing.value = true;
    window.setTimeout(() => (pressing.value = false), PRESS_ANIMATION_MS);
  },
);

// Open / close: the content fades out, the outline morphs between the pill and the circle, the new content fades in.
// Same element all along, so keyboard focus stays on it. Instant under reduced motion.
const button = ref<HTMLButtonElement>();
const contentHidden = ref(false);
let morphing = false;

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** Size and radius of the button as drawn now (a circle's radius is half its height, so it interpolates smoothly). */
function box(element: HTMLElement) {
  const { width, height } = element.getBoundingClientRect();
  const radius = timerCollapsed.value ? height / 2 : parseFloat(getComputedStyle(element).borderTopLeftRadius);
  return { width: `${width}px`, height: `${height}px`, borderRadius: `${radius}px` };
}

async function onClick() {
  const element = button.value;
  if (morphing) return;
  if (!element?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    timerCollapsed.value = !timerCollapsed.value;
    return;
  }
  morphing = true;
  try {
    contentHidden.value = true;
    await wait(FADE_MS);
    const from = box(element);
    timerCollapsed.value = !timerCollapsed.value;
    await nextTick();
    const to = box(element);
    await element.animate([from, to], { duration: MORPH_MS, easing: MORPH_EASING }).finished;
  } catch {
    // Animation cancelled (element removed): nothing to restore.
  } finally {
    contentHidden.value = false;
    morphing = false;
  }
}

onBeforeUnmount(() => window.clearTimeout(tickTimer));
</script>

<template>
  <div v-if="view" class="anchor" :class="`anchor--${corner}`">
    <button
      ref="button"
      type="button"
      class="timer"
      :class="[`timer--${view.variant}`, { 'timer--collapsed': timerCollapsed, 'timer--press': pressing }]"
      :data-state="timerCollapsed ? 'collapsed' : view.variant"
      :aria-label="label"
      data-testid="yhbs-timer"
      @click="onClick"
    >
      <span
        v-if="!timerCollapsed"
        class="timer__content"
        :class="{ 'timer__content--hidden': contentHidden }"
        aria-hidden="true"
      >
        <span v-if="view.variant === 'warning'" class="timer__dot" />{{ view.text }}
      </span>
      <span
        v-else
        class="timer__content timer__dot"
        :class="{ 'timer__dot--blinking': dotBlinking && !contentHidden, 'timer__content--hidden': contentHidden }"
        aria-hidden="true"
      />
    </button>
  </div>
</template>
