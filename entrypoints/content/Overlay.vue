<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { BYPASS_WAIT_MS, blockingGroups, createVisibleWait, marker, splitMarked } from '../../utils/content-logic';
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
// `waitDone` enables the buttons; the bar is a CSS animation (compositor), never updated from script while it runs.
const waitDone = ref(false);
const waitVisible = ref(!document.hidden);
const wait = createVisibleWait(BYPASS_WAIT_MS, waitVisible.value, () => (waitDone.value = true));
/** Visible time already spent when the bar animation was last started: it starts that far in (negative delay). */
const waitOffsetMs = ref(0);
/** Key of the bar fill: a new value restarts its animation. */
const waitRun = ref(0);

const pending = ref(false);
const granted = ref<number | null>(null);
const bypassText = computed(() => {
  if (granted.value !== null) return t('content_bypassGranted', `+${formatDuration(granted.value)}`);
  return t('content_needMore');
});
const announcement = computed(() => {
  if (granted.value !== null) return bypassText.value;
  return waitDone.value ? t('content_bypassReady') : '';
});

async function onGrant(seconds: number) {
  if (pending.value || !waitDone.value || granted.value !== null) return;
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

/** Pauses the wait while the page is hidden; back in view, the bar starts again from the visible time spent. */
function onVisibilityChange() {
  const visible = !document.hidden;
  wait.setVisible(visible);
  if (visible && !waitVisible.value) {
    waitOffsetMs.value = wait.elapsedMs();
    waitRun.value += 1;
  }
  waitVisible.value = visible;
}

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibilityChange);
  root.value?.focus({ preventScroll: true });
});
onBeforeUnmount(() => {
  wait.stop();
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
            :class="{ 'btn--primary': waitDone && granted === null }"
            :disabled="!waitDone || pending || granted !== null"
            :data-testid="`yhbs-bypass-${seconds}`"
            @click="onGrant(seconds)"
          >
            +{{ formatDuration(seconds) }}
          </button>
        </div>
        <p class="sr-only" aria-live="polite">{{ announcement }}</p>
        <div
          class="wait"
          :class="{ 'wait--done': waitDone, 'wait--paused': !waitVisible }"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="waitDone ? 100 : 0"
          :aria-label="t('content_waitLabel')"
          data-testid="yhbs-wait"
        >
          <div
            :key="waitRun"
            class="wait__fill"
            :style="{ animationDuration: `${BYPASS_WAIT_MS}ms`, animationDelay: `-${waitOffsetMs}ms` }"
          />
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
