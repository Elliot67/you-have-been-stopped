import { defineContentScript } from 'wxt/utils/define-content-script';
import {
  HEARTBEAT_MS,
  isTrackableUrl,
  preciseExpiryDelayMs,
  shouldApplyGrayscale,
  shouldShowBlockedPage,
  shouldShowOverlay,
  shouldShowTimer,
} from '../../utils/content-logic';
import { onMessage, sendMessage } from '../../utils/messaging';
import type { PageState } from '../../utils/types';
import { createGrayscale } from './grayscale';
import { createOverlay } from './overlay';
import { pageState, stateReceivedAt } from './store';
import { createTimer } from './timer';
import { watchUrl } from './url-watcher';

/**
 * A request without an answer after this delay is considered lost and no longer holds back the next one: a reply
 * that never comes (extension process killed on Firefox Android) must not stop the heartbeats of the page.
 */
const LOST_REQUEST_MS = HEARTBEAT_MS / 2;
/** Window within which an older state never overwrites a newer one. */
const STALE_WINDOW_MS = 60_000;

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_start',
  allFrames: false,
  // Styles are passed inline to the shadow roots: no fetch before mounting, no web accessible CSS.
  cssInjectionMode: 'manual',
  main(ctx) {
    if (!isTrackableUrl(location.href)) return;

    let fullscreen = false;
    // The tab is on its way to the blocked page: asked once per page.
    let blockedPageRequested = false;
    let regularTimer: number | undefined;
    let preciseTimer: number | undefined;
    /** `performance.now()` when the request in flight was sent, `null` when none. */
    let inFlightSince: number | null = null;
    let refreshAgain = false;
    // Replies can arrive out of order (heartbeat vs bypass vs push): an older request never overwrites a newer state.
    let requestSeq = 0;
    let appliedSeq = 0;
    let appliedComputedAt = 0;
    // First state not received yet (background still starting, e.g. Firefox session restore): retry with backoff.
    let retryDelayMs = 500;

    const overlay = createOverlay(ctx, {
      async grant(seconds) {
        const current = pageState.value;
        if (!current) return false;
        // No confirmation delay: the blocking screen goes away as soon as the background answers.
        try {
          const seq = ++requestSeq;
          const next = await sendMessage('grantBypass', { groupIds: current.expiredGroupIds, seconds });
          applyState(next, seq);
          return !shouldShowOverlay(next);
        } catch {
          return false;
        }
      },
      closeTab: () => void sendMessage('closeTab').catch(() => {}),
      openSettings: () => void sendMessage('openOptions').catch(() => {}),
    });
    const timer = createTimer(ctx);
    const grayscale = createGrayscale();

    function render() {
      if (ctx.isInvalid) return;
      const state = pageState.value;
      if (shouldShowBlockedPage(state) && !blockedPageRequested) {
        blockedPageRequested = true;
        sendMessage('showBlockedPage', { url: location.href }).catch(() => (blockedPageRequested = false));
      }
      const overlayShown = shouldShowOverlay(state);
      overlay.set(overlayShown);
      grayscale.set(shouldApplyGrayscale(state));
      timer.set(shouldShowTimer(state, { overlayShown, fullscreen }), state?.timerCorner ?? 'top-left');
    }

    /** `seq` of the request this state answers; pushes from the background have none and always apply. */
    function applyState(next: PageState, seq: number = requestSeq) {
      if (ctx.isInvalid || seq < appliedSeq) return;
      // A reply computed before a push that already arrived is stale (bounded, in case the clock jumped back).
      const age = appliedComputedAt - next.computedAt;
      if (age > 0 && age < STALE_WINDOW_MS) return;
      appliedSeq = seq;
      appliedComputedAt = next.computedAt;
      const wasTracked = pageState.value?.tracked ?? false;
      pageState.value = next;
      stateReceivedAt.value = performance.now();
      render();
      schedulePrecise();
      scheduleRegular();
      // A page that just became tracked (SPA navigation, settings change) starts its heartbeats now.
      if (next.tracked && !wasTracked) void refresh();
    }

    /** Heartbeat on tracked pages, plain `getState` otherwise. One request at a time, replies in order. */
    async function refresh() {
      if (ctx.isInvalid) return;
      if (inFlightSince !== null && performance.now() - inFlightSince < LOST_REQUEST_MS) {
        refreshAgain = true;
        return;
      }
      const sentAt = performance.now();
      inFlightSince = sentAt;
      // Next heartbeat planned now, not only once the answer is in: it still comes if this request is lost.
      scheduleRegular();
      try {
        const url = location.href;
        const seq = ++requestSeq;
        const next = pageState.value?.tracked
          ? await sendMessage('heartbeat', { url, visible: !document.hidden, hasFocus: document.hasFocus() })
          : await sendMessage('getState', { url });
        applyState(next, seq);
      } catch {
        // Background unreachable (starting, extension reloaded): the next event or heartbeat retries, and a page
        // without any state yet retries on its own, so a restored tab of an expired group still gets blocked.
        if (!pageState.value && !ctx.isInvalid) {
          ctx.setTimeout(() => void refresh(), retryDelayMs);
          retryDelayMs = Math.min(retryDelayMs * 2, 30_000);
        }
      } finally {
        if (inFlightSince === sentAt) inFlightSince = null;
        scheduleRegular();
        if (refreshAgain) {
          refreshAgain = false;
          void refresh();
        }
      }
    }

    /** Every 5 s while the page is tracked and visible (blocked pages included, so a reset unblocks them). */
    function scheduleRegular() {
      window.clearTimeout(regularTimer);
      regularTimer = undefined;
      if (!pageState.value?.tracked || document.hidden || ctx.isInvalid) return;
      regularTimer = ctx.setTimeout(() => void refresh(), HEARTBEAT_MS);
    }

    /** One extra heartbeat at the expected expiry, so blocking happens on time and not up to 5 s late. */
    function schedulePrecise() {
      window.clearTimeout(preciseTimer);
      preciseTimer = undefined;
      const state = pageState.value;
      const delay = state ? preciseExpiryDelayMs(state) : null;
      if (delay !== null) preciseTimer = ctx.setTimeout(() => void refresh(), delay);
    }

    const refreshIfTracked = () => {
      if (pageState.value?.tracked) void refresh();
    };
    ctx.addEventListener(document, 'visibilitychange', refreshIfTracked);
    ctx.addEventListener(window, 'focus', refreshIfTracked);
    ctx.addEventListener(window, 'blur', refreshIfTracked);
    ctx.addEventListener(document, 'fullscreenchange', () => {
      fullscreen = !!document.fullscreenElement;
      render();
    });
    // Back/forward cache: the page comes back as it was left, without a new load. A request sent as it left (hidden,
    // blur) may never get its reply (Firefox), and the state is old: ask again now.
    ctx.addEventListener(window, 'pageshow', (event) => {
      if (!event.persisted) return;
      inFlightSince = null;
      void refresh();
    });
    watchUrl(ctx, () => void refresh());

    const stopListening = onMessage('stateChanged', ({ data }) => applyState(data));
    ctx.onInvalidated(() => {
      stopListening();
      window.clearTimeout(regularTimer);
      window.clearTimeout(preciseTimer);
      grayscale.set(false);
    });

    void refresh();
  },
});
