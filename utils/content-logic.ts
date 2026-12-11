import { formatTimer } from './format';
import type { PageState } from './types';

/** Period of the heartbeat sent by tracked pages while visible. */
export const HEARTBEAT_MS = 5000;
/** Remaining time under which the timer turns to its warning state. */
export const WARN_SECONDS = 60;
/** Forced wait before the bypass buttons are enabled. */
export const BYPASS_WAIT_MS = 5000;
/** Remaining time under which an extra heartbeat is scheduled at the expected expiry. */
export const PRECISE_EXPIRY_THRESHOLD_SECONDS = 5;
/** Sent slightly after the expected expiry, so the background sees the time as used up. */
export const PRECISE_EXPIRY_MARGIN_MS = 100;
/** Lower bound of the precise expiry delay, so rounding never creates a tight loop. */
export const PRECISE_EXPIRY_MIN_DELAY_MS = 250;

/** The content script only acts on http(s) pages. */
export function isTrackableUrl(url: string): boolean {
  return /^https?:/i.test(url);
}

/** A bypass is running: the budget is used up but extra time is left. */
export function isBypassRunning(state: PageState): boolean {
  return !state.expired && (state.bypassRemainingSeconds ?? 0) > 0;
}

export function shouldShowOverlay(state: PageState | null | undefined): boolean {
  return !!state && state.tracked && state.expired && state.blockMode === 'overlay';
}

/** The tab must go to the blocked page (separate page block mode). */
export function shouldShowBlockedPage(state: PageState | null | undefined): boolean {
  return !!state && state.tracked && state.expired && state.blockMode === 'page';
}

export function shouldApplyGrayscale(state: PageState | null | undefined): boolean {
  return !!state && state.tracked && state.expired && state.blockMode === 'grayscale';
}

export function shouldShowTimer(
  state: PageState | null | undefined,
  context: { overlayShown: boolean; fullscreen: boolean },
): boolean {
  return !!state && state.tracked && state.showTimer && !context.overlayShown && !context.fullscreen;
}

export type TimerVariant = 'normal' | 'warning' | 'paused' | 'bypass' | 'expired';

export interface TimerView {
  variant: TimerVariant;
  /** Extra time is shown (`+0:42`), even when paused. */
  bypass: boolean;
  /** Seconds displayed (remaining time or remaining extra time), interpolated. */
  seconds: number;
  text: string;
  /** Budget consumption, interpolated and capped at the budget. */
  usedSeconds: number;
}

/**
 * Timer display for a `PageState` received `elapsedMs` ago.
 * Time is interpolated locally only while the page is counting.
 */
export function computeTimerView(state: PageState, elapsedMs: number): TimerView {
  const elapsed = state.counting ? Math.max(0, elapsedMs) / 1000 : 0;
  if (state.expired) {
    return { variant: 'expired', bypass: false, seconds: 0, text: formatTimer(0), usedSeconds: state.usedSeconds };
  }
  if (isBypassRunning(state)) {
    const seconds = Math.max(0, (state.bypassRemainingSeconds ?? 0) - elapsed);
    return {
      variant: state.counting ? 'bypass' : 'paused',
      bypass: true,
      seconds,
      text: `+${formatTimer(seconds)}`,
      usedSeconds: state.usedSeconds,
    };
  }
  const seconds = Math.max(0, state.remainingSeconds - elapsed);
  const usedSeconds = Math.min(state.usedSeconds + elapsed, Math.max(state.budgetSeconds, state.usedSeconds));
  let variant: TimerVariant = 'normal';
  if (!state.counting) variant = 'paused';
  else if (Math.ceil(seconds) < WARN_SECONDS) variant = 'warning';
  return { variant, bypass: false, seconds, text: formatTimer(seconds), usedSeconds };
}

/**
 * Milliseconds until the displayed value of a countdown changes (`formatTimer` rounds up),
 * so local ticks stay aligned with the whole seconds of the background value.
 */
export function msUntilNextTick(seconds: number): number {
  const ms = Math.max(0, seconds * 1000);
  const fraction = ms % 1000;
  return (fraction === 0 ? 1000 : fraction) + 10;
}

/**
 * Delay of the extra heartbeat sent at the expected expiry (budget or bypass),
 * or `null` when not needed (not counting, or more than a few seconds left).
 */
export function preciseExpiryDelayMs(state: PageState): number | null {
  if (!state.tracked || !state.counting) return null;
  let remaining: number;
  if (isBypassRunning(state)) remaining = state.bypassRemainingSeconds ?? 0;
  else if (state.expired) return null;
  else remaining = state.remainingSeconds;
  if (remaining >= PRECISE_EXPIRY_THRESHOLD_SECONDS) return null;
  return Math.max(PRECISE_EXPIRY_MIN_DELAY_MS, Math.round(remaining * 1000) + PRECISE_EXPIRY_MARGIN_MS);
}

export interface VisibleWait {
  /** Pauses (page hidden) or resumes (page visible) the wait. */
  setVisible: (visible: boolean) => void;
  /** Visible time spent so far, capped at the duration. */
  elapsedMs: () => number;
  /** Cancels the wait: `onDone` is never called. */
  stop: () => void;
}

/**
 * Calls `onDone` once `durationMs` of visible time have passed (bypass wait). No polling: timestamps on each
 * visibility change and a single timeout for the time left, so a busy page cannot make it late or jerky.
 */
export function createVisibleWait(
  durationMs: number,
  visible: boolean,
  onDone: () => void,
  now: () => number = () => performance.now(),
): VisibleWait {
  let spentMs = 0;
  let visibleSince: number | null = null;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let finished = false;

  function finish() {
    finished = true;
    visibleSince = null;
    spentMs = durationMs;
    onDone();
  }

  function setVisible(next: boolean) {
    if (finished) return;
    if (next && visibleSince === null) {
      visibleSince = now();
      timeout = setTimeout(finish, Math.max(0, durationMs - spentMs));
    } else if (!next && visibleSince !== null) {
      spentMs += now() - visibleSince;
      visibleSince = null;
      clearTimeout(timeout);
    }
  }

  setVisible(visible);
  return {
    setVisible,
    elapsedMs: () => Math.min(durationMs, spentMs + (visibleSince === null ? 0 : now() - visibleSince)),
    stop() {
      finished = true;
      clearTimeout(timeout);
    },
  };
}

/** Groups named on the blocking screen: the expired ones, or every matching group as a fallback. */
export function blockingGroups(state: PageState): { id: string; name: string }[] {
  const expired = state.groups.filter((group) => state.expiredGroupIds.includes(group.id));
  return expired.length > 0 ? expired : state.groups;
}

/** Placeholder passed as an i18n substitution, then replaced by `splitMarked()`. */
export function marker(index: number): string {
  return `\u0001${index}\u0002`;
}

/**
 * Splits a translated message built with `marker(i)` substitutions into parts, so the
 * substituted values can be styled (e.g. times in monospace) whatever the word order.
 */
export function splitMarked(text: string, values: string[]): { text: string; value: boolean }[] {
  const parts: { text: string; value: boolean }[] = [];
  const pattern = /\u0001(\d+)\u0002/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index), value: false });
    parts.push({ text: values[Number(match[1])] ?? '', value: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), value: false });
  return parts;
}
