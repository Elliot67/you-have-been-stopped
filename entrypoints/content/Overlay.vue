<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { BYPASS_WAIT_MS, blockingGroups, bypassWaitSecondsLeft, marker, splitMarked } from '../../utils/content-logic';
import { displayGroupName, formatResetsAt } from '../../utils/display';
import { formatDuration, formatTimer } from '../../utils/format';
import { t } from '../../utils/i18n';
import AppIcon from '../../components/AppIcon.vue';
// Inlined as a data URL: no web-accessible resource for sites to probe.
import mikeStop from '../../assets/media/mike/mike-stop.avif?inline';
import { pageState } from './store';

const props = defineProps<{
  grant: (seconds: number) => Promise<boolean>;
  closeTab: () => void;
  openSettings: () => void;
}>();

const root = ref<HTMLElement | null>(null);
/** Hidden if the page refuses to load it (e.g. a Content Security Policy without `data:` images). */
const mikeFailed = ref(false);
const state = computed(() => pageState.value);
const groups = computed(() => (state.value ? blockingGroups(state.value).map(displayGroupName) : []));
const host = computed(() => (state.value ? location.hostname.replace(/^www\./, '') : ''));
const durations = computed(() => state.value?.bypassDurationsSeconds ?? []);
const resetsAt = computed(() => (state.value ? formatResetsAt(state.value.resetsAt) : ''));
const usage = computed(() => {
  const values = [
    formatTimer(Math.min(state.value?.usedSeconds ?? 0, state.value?.budgetSeconds ?? 0)),
    formatTimer(state.value?.budgetSeconds ?? 0),
  ];
  return splitMarked(t('content_usedOfBudget', [marker(0), marker(1)]), values);
});

// Bypass wait: 5 s of visible time, starting again every time the blocking screen is mounted.
const visibleMs = ref(0);
const waitLeft = computed(() => bypassWaitSecondsLeft(visibleMs.value));
/** 0 to 1, drives the progress bar along the bottom of the extra time box (no countdown text). */
const waitProgress = computed(() => Math.min(1, visibleMs.value / BYPASS_WAIT_MS));
let lastCheck = performance.now();
let wasHidden = document.hidden;
function accumulate() {
  const now = performance.now();
  if (!wasHidden) visibleMs.value += now - lastCheck;
  lastCheck = now;
  wasHidden = document.hidden;
  if (waitLeft.value === 0) window.clearInterval(waitInterval);
}
const waitInterval = window.setInterval(accumulate, 100);

const pending = ref(false);
const granted = ref<number | null>(null);
const bypassText = computed(() => {
  if (granted.value !== null) return t('content_bypassGranted', `+${formatDuration(granted.value)}`);
  return t('content_needMore');
});
const announcement = computed(() => {
  if (granted.value !== null) return bypassText.value;
  return waitLeft.value === 0 ? t('content_bypassReady') : '';
});

async function onGrant(seconds: number) {
  if (pending.value || waitLeft.value > 0 || granted.value !== null) return;
  pending.value = true;
  const ok = await props.grant(seconds);
  pending.value = false;
  if (ok) granted.value = seconds;
}

/** Focus trap: Tab and Shift+Tab cycle through the enabled controls of the dialog. */
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Tab' || !root.value) return;
  const focusables = Array.from(root.value.querySelectorAll<HTMLElement>('button:not(:disabled)'));
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = (root.value.getRootNode() as ShadowRoot).activeElement;
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  if (event.shiftKey && (active === first || active === root.value)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

function onVisibilityChange() {
  accumulate();
}

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibilityChange);
  root.value?.focus({ preventScroll: true });
});
onBeforeUnmount(() => {
  window.clearInterval(waitInterval);
  document.removeEventListener('visibilitychange', onVisibilityChange);
});
</script>

<template>
  <div
    ref="root"
    class="overlay"
    role="dialog"
    aria-modal="true"
    aria-labelledby="yhbs-title"
    aria-describedby="yhbs-usage yhbs-resets"
    tabindex="-1"
    data-testid="yhbs-overlay"
    @keydown="onKeydown"
  >
    <div class="card">
      <!-- Status on the left, Mike stopping you on the right (grid areas in overlay.css). -->
      <div class="head" :class="{ 'head--alone': mikeFailed }">
        <p class="meta">
          <span v-for="(name, index) in groups" :key="index" class="chip">{{ name }}</span>
          <span class="host">{{ host }}</span>
        </p>

        <h1 id="yhbs-title" class="title">
          <span class="title__mark">{{ t('content_timesUp') }}</span>
        </h1>

        <p id="yhbs-usage" class="usage">
          <template v-for="(part, index) in usage" :key="index">
            <span v-if="part.value" class="time">{{ part.text }}</span>
            <template v-else>{{ part.text }}</template>
          </template>
        </p>
        <p id="yhbs-resets" class="resets">{{ resetsAt }}</p>

        <img
          v-if="!mikeFailed"
          class="mike"
          :src="mikeStop"
          alt=""
          aria-hidden="true"
          width="1024"
          height="1024"
          draggable="false"
          @error="mikeFailed = true"
        />
      </div>

      <section v-if="durations.length > 0" class="bypass" aria-labelledby="yhbs-bypass-text">
        <p id="yhbs-bypass-text" class="bypass__text">{{ bypassText }}</p>
        <div class="bypass__buttons">
          <button
            v-for="seconds in durations"
            :key="seconds"
            type="button"
            class="btn"
            :class="{ 'btn--primary': waitLeft === 0 && granted === null }"
            :disabled="waitLeft > 0 || pending || granted !== null"
            :data-testid="`yhbs-bypass-${seconds}`"
            @click="onGrant(seconds)"
          >
            +{{ formatDuration(seconds) }}
          </button>
        </div>
        <p class="sr-only" aria-live="polite">{{ announcement }}</p>
        <div
          class="wait"
          :class="{ 'wait--done': waitLeft === 0 }"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="Math.round(waitProgress * 100)"
          :aria-label="t('content_waitLabel')"
          data-testid="yhbs-wait"
        >
          <div class="wait__fill" :style="{ transform: `scaleX(${waitProgress})` }" />
        </div>
      </section>

      <div class="actions">
        <button type="button" class="btn btn--ghost" data-testid="yhbs-close-tab" @click="props.closeTab()">
          <span class="link">{{ t('content_closeTab') }}</span>
        </button>
        <button type="button" class="btn btn--ghost" data-testid="yhbs-open-settings" @click="props.openSettings()">
          <span class="link"
            >{{ t('content_settings') }}<span class="sr-only">{{ t('content_opensNewTab') }}</span
            ><AppIcon name="external-link" :size="16"
          /></span>
        </button>
      </div>
    </div>
  </div>
</template>
