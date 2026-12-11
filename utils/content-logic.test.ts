import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  blockingGroups,
  computeTimerView,
  createVisibleWait,
  isTrackableUrl,
  marker,
  msUntilNextTick,
  preciseExpiryDelayMs,
  shouldApplyGrayscale,
  shouldShowBlockedPage,
  shouldShowOverlay,
  shouldShowTimer,
  splitMarked,
} from './content-logic';
import { DEFAULT_SETTINGS, UNTRACKED_STATE_BASE, type PageState } from './types';

function state(overrides: Partial<PageState> = {}): PageState {
  return {
    ...UNTRACKED_STATE_BASE,
    computedAt: 0,
    bypassDurationsSeconds: DEFAULT_SETTINGS.bypassDurationsSeconds,
    showTimer: true,
    timerCorner: 'top-left',
    tracked: true,
    groups: [{ id: 'a', name: 'Social' }],
    counting: true,
    remainingSeconds: 600,
    usedSeconds: 300,
    budgetSeconds: 900,
    resetsAt: 0,
    ...overrides,
  };
}

const expired = (overrides: Partial<PageState> = {}) =>
  state({ expired: true, remainingSeconds: 0, usedSeconds: 900, expiredGroupIds: ['a'], ...overrides });

describe('isTrackableUrl', () => {
  it('accepts http(s) only', () => {
    expect(isTrackableUrl('https://example.com/')).toBe(true);
    expect(isTrackableUrl('http://example.com/')).toBe(true);
    expect(isTrackableUrl('file:///tmp/a.html')).toBe(false);
    expect(isTrackableUrl('about:blank')).toBe(false);
    expect(isTrackableUrl('chrome-extension://abc/popup.html')).toBe(false);
  });
});

describe('what to show', () => {
  it('shows the overlay only when expired in overlay mode', () => {
    expect(shouldShowOverlay(null)).toBe(false);
    expect(shouldShowOverlay(state())).toBe(false);
    expect(shouldShowOverlay(expired())).toBe(true);
    expect(shouldShowOverlay(expired({ blockMode: 'grayscale' }))).toBe(false);
    expect(shouldShowOverlay(expired({ tracked: false }))).toBe(false);
  });

  it('applies grayscale only when expired in grayscale mode', () => {
    expect(shouldApplyGrayscale(expired({ blockMode: 'grayscale' }))).toBe(true);
    expect(shouldApplyGrayscale(expired())).toBe(false);
    expect(shouldApplyGrayscale(state({ blockMode: 'grayscale' }))).toBe(false);
  });

  it('goes to the blocked page only when expired in separate page mode', () => {
    expect(shouldShowBlockedPage(expired({ blockMode: 'page' }))).toBe(true);
    expect(shouldShowBlockedPage(expired())).toBe(false);
    expect(shouldShowBlockedPage(state({ blockMode: 'page' }))).toBe(false);
    expect(shouldShowBlockedPage(expired({ blockMode: 'page', tracked: false }))).toBe(false);
    expect(shouldShowOverlay(expired({ blockMode: 'page' }))).toBe(false);
  });

  it('shows the timer on tracked pages, unless disabled, blocked by the overlay or fullscreen', () => {
    const visible = { overlayShown: false, fullscreen: false };
    expect(shouldShowTimer(state(), visible)).toBe(true);
    expect(shouldShowTimer(state({ tracked: false }), visible)).toBe(false);
    expect(shouldShowTimer(state({ showTimer: false }), visible)).toBe(false);
    expect(shouldShowTimer(state(), { overlayShown: true, fullscreen: false })).toBe(false);
    expect(shouldShowTimer(state(), { overlayShown: false, fullscreen: true })).toBe(false);
  });
});

describe('computeTimerView', () => {
  it('interpolates the remaining time while counting', () => {
    const view = computeTimerView(state({ remainingSeconds: 754 }), 4000);
    expect(view).toMatchObject({ variant: 'normal', bypass: false, text: '12:30', usedSeconds: 304 });
  });

  it('does not interpolate when paused', () => {
    expect(computeTimerView(state({ counting: false, remainingSeconds: 754 }), 4000)).toMatchObject({
      variant: 'paused',
      text: '12:34',
      usedSeconds: 300,
    });
  });

  it('switches to warning under one minute (displayed value)', () => {
    expect(computeTimerView(state({ remainingSeconds: 60 }), 0).variant).toBe('normal');
    expect(computeTimerView(state({ remainingSeconds: 59.5 }), 0).variant).toBe('normal');
    expect(computeTimerView(state({ remainingSeconds: 59 }), 0)).toMatchObject({ variant: 'warning', text: '0:59' });
    expect(computeTimerView(state({ remainingSeconds: 61 }), 2000).variant).toBe('warning');
  });

  it('never goes below zero nor past the budget', () => {
    expect(computeTimerView(state({ remainingSeconds: 3, usedSeconds: 897 }), 10000)).toMatchObject({
      text: '0:00',
      seconds: 0,
      usedSeconds: 900,
    });
  });

  it('shows the extra time during a bypass', () => {
    const bypass = state({ remainingSeconds: 0, usedSeconds: 900, bypassRemainingSeconds: 42 });
    expect(computeTimerView(bypass, 0)).toMatchObject({ variant: 'bypass', bypass: true, text: '+0:42' });
    expect(computeTimerView(bypass, 2000).text).toBe('+0:40');
    expect(computeTimerView({ ...bypass, counting: false }, 2000)).toMatchObject({
      variant: 'paused',
      bypass: true,
      text: '+0:42',
    });
  });

  it('shows 0:00 when expired', () => {
    expect(computeTimerView(expired({ blockMode: 'grayscale' }), 5000)).toMatchObject({
      variant: 'expired',
      text: '0:00',
    });
  });
});

describe('msUntilNextTick', () => {
  it('waits until the displayed second changes', () => {
    expect(msUntilNextTick(12.25)).toBe(260);
    expect(msUntilNextTick(12)).toBe(1010);
    expect(msUntilNextTick(0)).toBe(1010);
  });
});

describe('preciseExpiryDelayMs', () => {
  it('schedules an extra heartbeat at the expected expiry when less than 5 s are left', () => {
    expect(preciseExpiryDelayMs(state({ remainingSeconds: 3.2 }))).toBe(3300);
    expect(preciseExpiryDelayMs(state({ remainingSeconds: 5 }))).toBeNull();
    expect(preciseExpiryDelayMs(state({ remainingSeconds: 0 }))).toBe(250);
  });

  it('uses the extra time during a bypass', () => {
    expect(preciseExpiryDelayMs(state({ remainingSeconds: 0, bypassRemainingSeconds: 2 }))).toBe(2100);
    expect(preciseExpiryDelayMs(state({ remainingSeconds: 0, bypassRemainingSeconds: 20 }))).toBeNull();
  });

  it('is not needed when not counting, untracked or already expired', () => {
    expect(preciseExpiryDelayMs(state({ remainingSeconds: 2, counting: false }))).toBeNull();
    expect(preciseExpiryDelayMs(state({ remainingSeconds: 2, tracked: false }))).toBeNull();
    expect(preciseExpiryDelayMs(expired())).toBeNull();
  });
});

describe('createVisibleWait', () => {
  afterEach(() => vi.useRealTimers());

  function setup(visible: boolean) {
    vi.useFakeTimers();
    let clock = 0;
    const onDone = vi.fn();
    const wait = createVisibleWait(5000, visible, onDone, () => clock);
    const advance = (ms: number) => {
      clock += ms;
      vi.advanceTimersByTime(ms);
    };
    return { wait, onDone, advance };
  }

  it('is done after 5 s of visible time', () => {
    const { wait, onDone, advance } = setup(true);
    advance(4999);
    expect(onDone).not.toHaveBeenCalled();
    expect(wait.elapsedMs()).toBe(4999);
    advance(1);
    expect(onDone).toHaveBeenCalledOnce();
    expect(wait.elapsedMs()).toBe(5000);
  });

  it('does not count hidden time', () => {
    const { wait, onDone, advance } = setup(false);
    advance(10_000);
    expect(wait.elapsedMs()).toBe(0);
    wait.setVisible(true);
    advance(3000);
    wait.setVisible(false);
    advance(60_000);
    expect(onDone).not.toHaveBeenCalled();
    expect(wait.elapsedMs()).toBe(3000);
    wait.setVisible(true);
    wait.setVisible(true);
    advance(1999);
    expect(onDone).not.toHaveBeenCalled();
    advance(1);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('never calls back once stopped', () => {
    const { wait, onDone, advance } = setup(true);
    advance(2000);
    wait.stop();
    wait.setVisible(true);
    advance(10_000);
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe('blockingGroups', () => {
  it('names the expired groups, or every group as a fallback', () => {
    const groups = [
      { id: 'a', name: 'Social' },
      { id: 'b', name: 'News' },
    ];
    expect(blockingGroups(expired({ groups, expiredGroupIds: ['b'] }))).toEqual([{ id: 'b', name: 'News' }]);
    expect(blockingGroups(state({ groups }))).toEqual(groups);
  });
});

describe('splitMarked', () => {
  it('splits a message around its substituted values, whatever their order', () => {
    const text = `${marker(1)} out of ${marker(0)}!`;
    expect(splitMarked(text, ['A', 'B'])).toEqual([
      { text: 'B', value: true },
      { text: ' out of ', value: false },
      { text: 'A', value: true },
      { text: '!', value: false },
    ]);
  });

  it('keeps a message without markers as one part', () => {
    expect(splitMarked('content_usedOfBudget', ['A'])).toEqual([{ text: 'content_usedOfBudget', value: false }]);
  });
});
