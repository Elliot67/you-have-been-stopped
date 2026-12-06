import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyBypassGrant,
  applyHeartbeat,
  buildPageState,
  getCurrentUsage,
  getTabDeltaMs,
  isTabCounting,
  MAX_GAP_MS,
  reconcileGroups,
  WINDOW_ID_NONE,
  type Accounts,
  type TabClock,
} from './accounting';
import { createGroup, DEFAULT_SETTINGS, type Group, type GroupUsage, type Weekdays } from './types';

// Timezone is Europe/Paris (vitest.config.ts). Wednesday 4 March 2026, 10:00 local.
const local = (y: number, m: number, d: number, h = 0, min = 0, s = 0) => new Date(y, m - 1, d, h, min, s).getTime();
const NOW = local(2026, 3, 4, 10);
const TODAY = local(2026, 3, 4);
const SEC = 1000;

const ALL_DAYS: Weekdays = [true, true, true, true, true, true, true];
const NOT_WEDNESDAY: Weekdays = [true, true, true, false, true, true, true];

function group(overrides: Partial<Group> = {}): Group {
  return createGroup({ name: 'Social', sites: 'reddit.com', budgetMinutes: 10, ...overrides });
}

function usage(overrides: Partial<GroupUsage> = {}): GroupUsage {
  return { periodStart: TODAY, usedSeconds: 0, lastCountedAt: TODAY, ...overrides };
}

const empty = (): Accounts => ({ usage: {} });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('isTabCounting', () => {
  const base = { tabActive: true, tabWindowId: 1, focusedWindowId: 1, visible: true, hasFocus: true };

  it('counts the active tab of the focused window', () => {
    expect(isTabCounting(base)).toBe(true);
  });

  it('does not count a background tab', () => {
    expect(isTabCounting({ ...base, tabActive: false })).toBe(false);
  });

  it('does not count a tab of another window', () => {
    expect(isTabCounting({ ...base, focusedWindowId: 2 })).toBe(false);
  });

  it('does not count when no browser window is focused', () => {
    expect(isTabCounting({ ...base, focusedWindowId: WINDOW_ID_NONE })).toBe(false);
  });

  it('ignores the page focus on desktop', () => {
    expect(isTabCounting({ ...base, hasFocus: false, visible: false })).toBe(true);
  });

  it('uses the page focus and visibility without windows API (Android)', () => {
    const android = { ...base, focusedWindowId: null };
    expect(isTabCounting(android)).toBe(true);
    expect(isTabCounting({ ...android, hasFocus: false })).toBe(false);
    expect(isTabCounting({ ...android, visible: false })).toBe(false);
    expect(isTabCounting({ ...android, tabActive: false })).toBe(false);
  });
});

describe('getTabDeltaMs', () => {
  const clock = (lastHeartbeatAt: number, counting = true): TabClock => ({
    lastHeartbeatAt,
    countingGroupIds: counting ? ['g'] : [],
  });

  it('is 0 for the first heartbeat of a tab', () => {
    expect(getTabDeltaMs(undefined, NOW)).toBe(0);
  });

  it('is 0 when the tab was not counting at the start of the interval', () => {
    expect(getTabDeltaMs(clock(NOW - 5 * SEC, false), NOW)).toBe(0);
  });

  it('is the elapsed time since the last heartbeat', () => {
    expect(getTabDeltaMs(clock(NOW - 5 * SEC), NOW)).toBe(5 * SEC);
  });

  it('does not count a gap after sleep or suspension', () => {
    expect(MAX_GAP_MS).toBe(10 * SEC);
    expect(getTabDeltaMs(clock(NOW - MAX_GAP_MS), NOW)).toBe(MAX_GAP_MS);
    expect(getTabDeltaMs(clock(NOW - MAX_GAP_MS - 1), NOW)).toBe(0);
    expect(getTabDeltaMs(clock(NOW - 3600 * SEC), NOW)).toBe(0);
  });

  it('counts 0 when the clock went backward', () => {
    expect(getTabDeltaMs(clock(NOW + 60 * SEC), NOW)).toBe(0);
  });
});

describe('getCurrentUsage', () => {
  it('keeps the usage of the current period', () => {
    const g = group();
    const u = usage({ usedSeconds: 42 });
    expect(getCurrentUsage(g, u, NOW)).toBe(u);
  });

  it('starts a fresh usage at the period start, without bypass', () => {
    const g = group();
    const old = usage({
      periodStart: local(2026, 3, 3),
      usedSeconds: 600,
      bypass: { grantedSeconds: 30, remainingSeconds: 20, grantedAt: 0 },
    });
    expect(getCurrentUsage(g, old, NOW)).toEqual({ periodStart: TODAY, usedSeconds: 0, lastCountedAt: TODAY });
    expect(getCurrentUsage(g, undefined, NOW)).toEqual({ periodStart: TODAY, usedSeconds: 0, lastCountedAt: TODAY });
  });

  it('follows the group period', () => {
    const g = group({ periodSeconds: 3600 });
    expect(getCurrentUsage(g, undefined, NOW + 125 * SEC).periodStart).toBe(NOW);
  });
});

describe('applyHeartbeat', () => {
  it('creates usage on the first counted interval', () => {
    const g = group();
    const result = applyHeartbeat([g], [g.id], empty(), 5 * SEC, NOW);
    expect(result.usage[g.id]).toEqual({ periodStart: TODAY, usedSeconds: 5, lastCountedAt: NOW });
    expect(result.usageChanged).toBe(true);
    expect(result.pushGroupIds).toEqual([]);
  });

  it('accumulates on existing usage', () => {
    const g = group();
    const accounts: Accounts = {
      usage: { [g.id]: usage({ usedSeconds: 100, lastCountedAt: NOW - 5 * SEC }) },
    };
    const result = applyHeartbeat([g], [g.id], accounts, 5 * SEC, NOW);
    expect(result.usage[g.id]).toEqual({ periodStart: TODAY, usedSeconds: 105, lastCountedAt: NOW });
  });

  it('drops a leftover bypass once the budget is no longer used up (budget raised)', () => {
    const g = group({ budgetMinutes: 20 });
    const bypass = { grantedSeconds: 300, remainingSeconds: 240, grantedAt: NOW - 60 * SEC };
    const accounts: Accounts = { usage: { [g.id]: usage({ usedSeconds: 15 * 60, bypass }) } };
    const result = applyHeartbeat([g], [g.id], accounts, 5 * SEC, NOW);
    expect(result.usage[g.id]!.bypass).toBeUndefined();
    expect(result.usage[g.id]!.usedSeconds).toBe(15 * 60 + 5);
  });

  it('does not mutate its input', () => {
    const g = group();
    const accounts: Accounts = { usage: { [g.id]: usage({ usedSeconds: 1 }) } };
    const snapshot = structuredClone(accounts);
    applyHeartbeat([g], [g.id], accounts, 5 * SEC, NOW);
    expect(accounts).toEqual(snapshot);
  });

  it('changes nothing when there is no time to credit', () => {
    const g = group();
    const accounts: Accounts = { usage: { [g.id]: usage({ usedSeconds: 1 }) } };
    const result = applyHeartbeat([g], [g.id], accounts, 0, NOW);
    expect(result.usageChanged).toBe(false);
    expect(result.usage).toEqual(accounts.usage);
  });

  it('only credits the groups the tab was counting for', () => {
    const a = group();
    const b = group();
    const result = applyHeartbeat([a, b], [a.id], empty(), 5 * SEC, NOW);
    expect(result.usage[a.id]!.usedSeconds).toBe(5);
    expect(result.usage[b.id]).toEqual({ periodStart: TODAY, usedSeconds: 0, lastCountedAt: TODAY });
  });

  it('never counts the same interval twice across tabs of a group', () => {
    const g = group();
    // Tab A credited at NOW, tab B one second later with a 5 s interval: only 1 s is new.
    const afterA = applyHeartbeat([g], [g.id], empty(), 5 * SEC, NOW);
    const afterB = applyHeartbeat([g], [g.id], afterA, 5 * SEC, NOW + SEC);
    expect(afterB.usage[g.id]!.usedSeconds).toBe(6);
    expect(afterB.usage[g.id]!.lastCountedAt).toBe(NOW + SEC);
    // Same instant: nothing new.
    const again = applyHeartbeat([g], [g.id], afterB, 5 * SEC, NOW + SEC);
    expect(again.usage[g.id]!.usedSeconds).toBe(6);
    expect(again.usageChanged).toBe(false);
  });

  it('resets usage lazily on a new period, drops the bypass and asks for a push', () => {
    const g = group();
    const accounts: Accounts = {
      usage: {
        [g.id]: usage({
          periodStart: local(2026, 3, 3),
          usedSeconds: 600,
          lastCountedAt: local(2026, 3, 3, 23, 59, 58),
          bypass: { grantedSeconds: 60, remainingSeconds: 40, grantedAt: local(2026, 3, 3, 23, 59) },
        }),
      },
    };
    // Heartbeat 3 s after midnight with a 5 s interval: only the 3 s of the new period count.
    const result = applyHeartbeat([g], [g.id], accounts, 5 * SEC, TODAY + 3 * SEC);
    expect(result.usage[g.id]).toEqual({ periodStart: TODAY, usedSeconds: 3, lastCountedAt: TODAY + 3 * SEC });
    expect(result.pushGroupIds).toEqual([g.id]);
  });

  it('resets at local midnight on the DST change day', () => {
    const g = group();
    const sat = local(2026, 3, 28);
    const sun = local(2026, 3, 29);
    const accounts: Accounts = { usage: { [g.id]: usage({ periodStart: sat, usedSeconds: 600 }) } };
    const result = applyHeartbeat([g], [g.id], accounts, 0, sun + 2 * SEC);
    expect(result.usage[g.id]!.periodStart).toBe(sun);
    expect(result.usage[g.id]!.usedSeconds).toBe(0);
  });

  it('counts nothing on an inactive day, only moving lastCountedAt', () => {
    const g = group({ activeDays: NOT_WEDNESDAY, budgetMinutes: 0 });
    const result = applyHeartbeat([g], [g.id], empty(), 5 * SEC, NOW);
    expect(result.usage[g.id]!.usedSeconds).toBe(0);
    expect(result.usage[g.id]!.lastCountedAt).toBe(NOW);
    expect(result.pushGroupIds).toEqual([]);
  });

  it('counts nothing on an expired group', () => {
    const g = group();
    const accounts: Accounts = {
      usage: { [g.id]: usage({ usedSeconds: 600, lastCountedAt: NOW - 5 * SEC }) },
    };
    const result = applyHeartbeat([g], [g.id], accounts, 5 * SEC, NOW);
    expect(result.usage[g.id]).toEqual(accounts.usage[g.id]);
    expect(result.usageChanged).toBe(false);
  });

  it('counts nothing when the page is blocked by another of its groups', () => {
    const blocked = group({ blockMode: 'grayscale' });
    const other = group();
    const accounts: Accounts = { usage: { [blocked.id]: usage({ usedSeconds: 600 }) } };
    const result = applyHeartbeat([blocked, other], [blocked.id, other.id], accounts, 5 * SEC, NOW);
    expect(result.usage[other.id]!.usedSeconds).toBe(0);
    expect(result.usage[other.id]!.lastCountedAt).toBe(TODAY);
  });

  it('always blocks with a zero budget on an active day', () => {
    const g = group({ budgetMinutes: 0 });
    const result = applyHeartbeat([g], [g.id], empty(), 5 * SEC, NOW);
    expect(result.usage[g.id]!.usedSeconds).toBe(0);
    expect(result.usage[g.id]!.lastCountedAt).toBe(TODAY);
  });

  it('reports expiry when the budget gets used up', () => {
    const g = group();
    const accounts: Accounts = {
      usage: { [g.id]: usage({ usedSeconds: 598, lastCountedAt: NOW - 5 * SEC }) },
    };
    const result = applyHeartbeat([g], [g.id], accounts, 5 * SEC, NOW);
    expect(result.usage[g.id]!.usedSeconds).toBe(603);
    expect(result.pushGroupIds).toEqual([g.id]);
  });

  it('does not report expiry while budget remains', () => {
    const g = group();
    const accounts: Accounts = {
      usage: { [g.id]: usage({ usedSeconds: 590, lastCountedAt: NOW - 5 * SEC }) },
    };
    expect(applyHeartbeat([g], [g.id], accounts, 5 * SEC, NOW).pushGroupIds).toEqual([]);
  });

  it('consumes a running bypass instead of the budget', () => {
    const g = group();
    const bypass = { grantedSeconds: 30, remainingSeconds: 30, grantedAt: NOW - 5 * SEC };
    const accounts: Accounts = {
      usage: { [g.id]: usage({ usedSeconds: 600, lastCountedAt: NOW - 5 * SEC, bypass }) },
    };
    const result = applyHeartbeat([g], [g.id], accounts, 5 * SEC, NOW);
    expect(result.usage[g.id]!.usedSeconds).toBe(600);
    expect(result.usage[g.id]!.bypass).toEqual({ ...bypass, remainingSeconds: 25 });
    expect(result.usage[g.id]!.lastCountedAt).toBe(NOW);
    expect(result.pushGroupIds).toEqual([]);
  });

  it('clears the bypass when used up and reports expiry', () => {
    const g = group();
    const bypass = { grantedSeconds: 30, remainingSeconds: 3, grantedAt: NOW - 30 * SEC };
    const accounts: Accounts = {
      usage: { [g.id]: usage({ usedSeconds: 600, lastCountedAt: NOW - 5 * SEC, bypass }) },
    };
    const result = applyHeartbeat([g], [g.id], accounts, 5 * SEC, NOW);
    expect(result.usage[g.id]!.bypass).toBeUndefined();
    expect(result.usage[g.id]!.usedSeconds).toBe(600);
    expect(result.pushGroupIds).toEqual([g.id]);
  });

  it('recovers when the clock went backward', () => {
    const g = group();
    const accounts: Accounts = {
      usage: { [g.id]: usage({ usedSeconds: 10, lastCountedAt: NOW + 3600 * SEC }) },
    };
    const result = applyHeartbeat([g], [g.id], accounts, 5 * SEC, NOW);
    expect(result.usage[g.id]).toMatchObject({ usedSeconds: 10, lastCountedAt: NOW });
    expect(result.usageChanged).toBe(true);
    const next = applyHeartbeat([g], [g.id], result, 5 * SEC, NOW + 5 * SEC);
    expect(next.usage[g.id]!.usedSeconds).toBe(15);
  });

  it('lets each group of a page count independently', () => {
    const a = group({ budgetMinutes: 10 });
    const b = group({ budgetMinutes: 60 });
    const accounts: Accounts = {
      usage: { [a.id]: usage({ usedSeconds: 100, lastCountedAt: NOW - 5 * SEC }) },
    };
    const result = applyHeartbeat([a, b], [a.id, b.id], accounts, 5 * SEC, NOW);
    expect(result.usage[a.id]!.usedSeconds).toBe(105);
    expect(result.usage[b.id]!.usedSeconds).toBe(5);
  });
});

describe('applyBypassGrant', () => {
  const durations = DEFAULT_SETTINGS.bypassDurationsSeconds;
  const expiredUsage = () => usage({ usedSeconds: 600, lastCountedAt: NOW - 20 * SEC });

  it('grants extra time to an expired group', () => {
    const g = group();
    const result = applyBypassGrant([g], { usage: { [g.id]: expiredUsage() } }, 30, durations, NOW);
    expect(result.grantedGroupIds).toEqual([g.id]);
    expect(result.usage[g.id]).toEqual({
      ...expiredUsage(),
      lastCountedAt: NOW,
      bypass: { grantedSeconds: 30, remainingSeconds: 30, grantedAt: NOW },
    });
    expect(result.usageChanged).toBe(true);
  });

  it('rejects a duration that is not configured', () => {
    const g = group();
    const accounts = { usage: { [g.id]: expiredUsage() } };
    for (const seconds of [45, 0, -30]) {
      const result = applyBypassGrant([g], accounts, seconds, durations, NOW);
      expect(result.grantedGroupIds).toEqual([]);
      expect(result.usageChanged).toBe(false);
      expect(result.usage).toEqual(accounts.usage);
    }
  });

  it('ignores groups that are not expired', () => {
    const notUsed = group();
    const running = group();
    const inactive = group({ activeDays: NOT_WEDNESDAY });
    const stale = group();
    const accounts: Accounts = {
      usage: {
        [running.id]: usage({
          usedSeconds: 600,
          bypass: { grantedSeconds: 60, remainingSeconds: 10, grantedAt: NOW - 50 * SEC },
        }),
        [inactive.id]: usage({ usedSeconds: 600 }),
        [stale.id]: usage({ periodStart: local(2026, 3, 3), usedSeconds: 600 }),
      },
    };
    const result = applyBypassGrant([notUsed, running, inactive, stale], accounts, 60, durations, NOW);
    expect(result.grantedGroupIds).toEqual([]);
    expect(result.usage[running.id]!.bypass!.remainingSeconds).toBe(10);
  });

  it('grants every expired group of the page at once', () => {
    const a = group();
    const b = group({ blockMode: 'grayscale', budgetMinutes: 0 });
    const result = applyBypassGrant([a, b], { usage: { [a.id]: expiredUsage() } }, 300, durations, NOW);
    expect(result.grantedGroupIds).toEqual([a.id, b.id]);
    expect(result.usage[b.id]).toEqual({
      periodStart: TODAY,
      usedSeconds: 0,
      lastCountedAt: NOW,
      bypass: { grantedSeconds: 300, remainingSeconds: 300, grantedAt: NOW },
    });
  });

  it('is consumed from the grant time only, then unlimited grants are possible', () => {
    const g = group();
    const granted = applyBypassGrant([g], { usage: { [g.id]: expiredUsage() } }, 30, durations, NOW);
    // The tab interval started before the grant: only the 2 s after it are taken from the bypass.
    const consumed = applyHeartbeat([g], [g.id], granted, 5 * SEC, NOW + 2 * SEC);
    expect(consumed.usage[g.id]!.bypass!.remainingSeconds).toBe(28);
    // Bypass used up: blocked again, and a new grant works.
    const used = applyHeartbeat([g], [g.id], consumed, 10 * SEC, NOW + 12 * SEC);
    const usedUp = applyHeartbeat([g], [g.id], used, 10 * SEC, NOW + 22 * SEC);
    const end = applyHeartbeat([g], [g.id], usedUp, 10 * SEC, NOW + 32 * SEC);
    expect(end.usage[g.id]!.bypass).toBeUndefined();
    expect(end.pushGroupIds).toEqual([g.id]);
    expect(end.usage[g.id]!.usedSeconds).toBe(600);
    const again = applyBypassGrant([g], end, 60, durations, NOW + 40 * SEC);
    expect(again.grantedGroupIds).toEqual([g.id]);
    expect(again.usage[g.id]!.bypass).toEqual({ grantedSeconds: 60, remainingSeconds: 60, grantedAt: NOW + 40 * SEC });
  });

  it('is lost when the period resets', () => {
    const g = group();
    const granted = applyBypassGrant([g], { usage: { [g.id]: expiredUsage() } }, 300, durations, NOW);
    const tomorrow = local(2026, 3, 5, 0, 0, 5);
    const result = applyHeartbeat([g], [g.id], granted, 5 * SEC, tomorrow);
    expect(result.usage[g.id]!.bypass).toBeUndefined();
    expect(result.usage[g.id]!.usedSeconds).toBe(5);
  });
});

describe('reconcileGroups', () => {
  it('removes the usage of deleted groups', () => {
    const kept = group();
    const accounts: Accounts = {
      usage: { [kept.id]: usage(), gone: usage() },
    };
    const result = reconcileGroups([kept, group({ id: 'gone' })], [kept], accounts, NOW);
    expect(Object.keys(result.usage)).toEqual([kept.id]);
    expect(result.usageChanged).toBe(true);
  });

  it('starts a new period with zero usage when the period changes', () => {
    const before = group({ periodSeconds: 86400 });
    const after = { ...before, periodSeconds: 43200 as const };
    const accounts: Accounts = {
      usage: {
        [before.id]: usage({ usedSeconds: 500, bypass: { grantedSeconds: 30, remainingSeconds: 30, grantedAt: 0 } }),
      },
    };
    const result = reconcileGroups([before], [after], accounts, NOW);
    // 12 h period: 00:00 to 12:00, the same start as the day period, but usage still restarts.
    expect(result.usage[before.id]).toEqual({ periodStart: TODAY, usedSeconds: 0, lastCountedAt: NOW });
    expect(result.usageChanged).toBe(true);
  });

  it('keeps usage when other settings change', () => {
    const before = group();
    const after = { ...before, budgetMinutes: 5, name: 'Renamed' };
    const accounts: Accounts = {
      usage: { [before.id]: usage({ usedSeconds: 500 }) },
    };
    const result = reconcileGroups([before], [after], accounts, NOW);
    expect(result.usage).toEqual(accounts.usage);
    expect(result.usageChanged).toBe(false);
  });

  it('creates no usage for new groups', () => {
    const existing = group();
    const added = group();
    const accounts: Accounts = { usage: { [existing.id]: usage({ usedSeconds: 42 }) } };
    const result = reconcileGroups([existing], [existing, added], accounts, NOW);
    expect(result.usage).toEqual(accounts.usage);
    expect(result.usageChanged).toBe(false);
  });

  it('cleans up without previous groups (on wake)', () => {
    const g = group();
    const result = reconcileGroups(undefined, [g], { usage: { orphan: usage() } }, NOW);
    expect(result.usage).toEqual({});
    expect(result.usageChanged).toBe(true);
  });
});

describe('buildPageState', () => {
  const settings = { ...DEFAULT_SETTINGS, showTimer: false, timerCorner: 'bottom-right' as const };

  it('is untracked without matching group, with display settings', () => {
    expect(buildPageState([], {}, settings, true, NOW)).toEqual({
      computedAt: NOW,
      tracked: false,
      groups: [],
      counting: false,
      remainingSeconds: 0,
      usedSeconds: 0,
      budgetSeconds: 0,
      resetsAt: 0,
      expired: false,
      blockMode: 'overlay',
      expiredGroupIds: [],
      bypassDurationsSeconds: [30, 60, 300],
      showTimer: false,
      timerCorner: 'bottom-right',
    });
  });

  it('describes a single counting group', () => {
    const g = group({ name: 'News', budgetMinutes: 15 });
    const state = buildPageState([g], { [g.id]: usage({ usedSeconds: 120 }) }, settings, true, NOW);
    expect(state).toEqual({
      computedAt: NOW,
      tracked: true,
      groups: [{ id: g.id, name: 'News' }],
      counting: true,
      remainingSeconds: 780,
      usedSeconds: 120,
      budgetSeconds: 900,
      resetsAt: local(2026, 3, 5),
      expired: false,
      blockMode: 'overlay',
      expiredGroupIds: [],
      bypassDurationsSeconds: [30, 60, 300],
      showTimer: false,
      timerCorner: 'bottom-right',
    });
  });

  it('ignores usage of a previous period', () => {
    const g = group();
    const state = buildPageState(
      [g],
      { [g.id]: usage({ periodStart: local(2026, 3, 3), usedSeconds: 600 }) },
      settings,
      true,
      NOW,
    );
    expect(state).toMatchObject({ expired: false, usedSeconds: 0, remainingSeconds: 600 });
  });

  it('uses the most constrained group', () => {
    const big = group({ budgetMinutes: 60, periodSeconds: 604800 });
    const small = group({ budgetMinutes: 10, periodSeconds: 3600 });
    const state = buildPageState(
      [big, small],
      {
        [big.id]: usage({ periodStart: local(2026, 3, 1), usedSeconds: 3000 }),
        [small.id]: usage({ periodStart: NOW, usedSeconds: 60 }),
      },
      settings,
      true,
      NOW,
    );
    expect(state).toMatchObject({
      remainingSeconds: 540,
      usedSeconds: 60,
      budgetSeconds: 600,
      resetsAt: NOW + 3600 * SEC,
    });
  });

  it('ignores groups on an inactive day for the remaining time, unless all are inactive', () => {
    const inactive = group({ budgetMinutes: 1, activeDays: NOT_WEDNESDAY });
    const active = group({ budgetMinutes: 30, activeDays: ALL_DAYS });
    expect(buildPageState([inactive, active], {}, settings, true, NOW)).toMatchObject({
      remainingSeconds: 1800,
      counting: true,
    });
    expect(buildPageState([inactive], {}, settings, true, NOW)).toMatchObject({
      remainingSeconds: 60,
      counting: false,
      expired: false,
    });
  });

  it('is not counting when the tab is not counting', () => {
    const g = group();
    expect(buildPageState([g], {}, settings, false, NOW).counting).toBe(false);
  });

  it('is expired and not counting once the budget is used up', () => {
    const g = group({ blockMode: 'grayscale' });
    const state = buildPageState([g], { [g.id]: usage({ usedSeconds: 600 }) }, settings, true, NOW);
    expect(state).toMatchObject({
      expired: true,
      counting: false,
      remainingSeconds: 0,
      blockMode: 'grayscale',
      expiredGroupIds: [g.id],
    });
    expect(state.bypassRemainingSeconds).toBeUndefined();
  });

  it('lets overlay win across expired groups', () => {
    const gray = group({ blockMode: 'grayscale' });
    const overlay = group({ blockMode: 'overlay' });
    const notExpired = group({ blockMode: 'grayscale', budgetMinutes: 60 });
    const used = { [gray.id]: usage({ usedSeconds: 600 }), [overlay.id]: usage({ usedSeconds: 600 }) };
    const all = buildPageState([gray, overlay, notExpired], used, settings, true, NOW);
    expect(all).toMatchObject({ blockMode: 'overlay', expiredGroupIds: [gray.id, overlay.id] });
    const grayOnly = buildPageState([gray, notExpired], used, settings, true, NOW);
    expect(grayOnly).toMatchObject({ blockMode: 'grayscale', expiredGroupIds: [gray.id] });
  });

  it('lets the separate page win across expired groups', () => {
    const page = group({ blockMode: 'page' });
    const overlay = group({ blockMode: 'overlay' });
    const notExpired = group({ blockMode: 'page', budgetMinutes: 60 });
    const used = { [page.id]: usage({ usedSeconds: 600 }), [overlay.id]: usage({ usedSeconds: 600 }) };
    expect(buildPageState([overlay, page], used, settings, true, NOW).blockMode).toBe('page');
    expect(buildPageState([overlay, notExpired], used, settings, true, NOW).blockMode).toBe('overlay');
  });

  it('reports the smallest running bypass and keeps counting', () => {
    const a = group();
    const b = group();
    const bypass = (remainingSeconds: number) => ({ grantedSeconds: 60, remainingSeconds, grantedAt: NOW });
    const state = buildPageState(
      [a, b],
      {
        [a.id]: usage({ usedSeconds: 600, bypass: bypass(40) }),
        [b.id]: usage({ usedSeconds: 900, bypass: bypass(12) }),
      },
      settings,
      true,
      NOW,
    );
    expect(state).toMatchObject({ expired: false, counting: true, remainingSeconds: 0, bypassRemainingSeconds: 12 });
  });
});
