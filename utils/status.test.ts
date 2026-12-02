import { describe, expect, it } from 'vitest';
import { getPeriodStart } from './periods';
import { getGroupStatus } from './status';
import { createGroup } from './types';
import type { Group, GroupUsage } from './types';

// Thursday 2026-01-15 at 15:00 local time (Europe/Paris).
const NOW = new Date(2026, 0, 15, 15).getTime();
const TODAY = new Date(2026, 0, 15).getTime();
const TOMORROW = new Date(2026, 0, 16).getTime();
const YESTERDAY = new Date(2026, 0, 14).getTime();

function group(overrides: Partial<Group> = {}): Group {
  return createGroup({ name: 'Social', sites: 'reddit.com', budgetMinutes: 10, periodSeconds: 86400, ...overrides });
}

function usage(overrides: Partial<GroupUsage> = {}): GroupUsage {
  return { periodStart: TODAY, usedSeconds: 0, lastCountedAt: NOW, ...overrides };
}

describe('getGroupStatus', () => {
  it('without usage: nothing used, full budget left', () => {
    expect(getGroupStatus(group(), undefined, NOW)).toEqual({
      usedSeconds: 0,
      budgetSeconds: 600,
      remainingSeconds: 600,
      activeDay: true,
      budgetExhausted: false,
      bypassRemainingSeconds: undefined,
      expired: false,
      periodStart: TODAY,
      resetsAt: TOMORROW,
    });
  });

  it('uses the current period usage', () => {
    const status = getGroupStatus(group(), usage({ usedSeconds: 240 }), NOW);
    expect(status.usedSeconds).toBe(240);
    expect(status.remainingSeconds).toBe(360);
    expect(status.expired).toBe(false);
  });

  it('follows the group period', () => {
    const status = getGroupStatus(group({ periodSeconds: 3600 }), undefined, NOW);
    expect(status.periodStart).toBe(getPeriodStart(NOW, 3600));
    expect(status.resetsAt).toBe(NOW + 3600 * 1000);
  });

  it('lazy reset: usage from an older period counts as 0, and its bypass is dropped', () => {
    const old = usage({
      periodStart: YESTERDAY,
      usedSeconds: 900,
      bypass: { grantedSeconds: 60, remainingSeconds: 60, grantedAt: NOW - 1000 },
    });
    const status = getGroupStatus(group(), old, NOW);
    expect(status.usedSeconds).toBe(0);
    expect(status.remainingSeconds).toBe(600);
    expect(status.budgetExhausted).toBe(false);
    expect(status.bypassRemainingSeconds).toBeUndefined();
    expect(status.expired).toBe(false);
    expect(status.periodStart).toBe(TODAY);
  });

  it('expires once the budget is used up', () => {
    for (const usedSeconds of [600, 750]) {
      const status = getGroupStatus(group(), usage({ usedSeconds }), NOW);
      expect(status.remainingSeconds).toBe(0);
      expect(status.budgetExhausted).toBe(true);
      expect(status.expired).toBe(true);
      expect(status.bypassRemainingSeconds).toBeUndefined();
    }
  });

  it('inactive day: never exhausted nor expired, used time still reported', () => {
    // 2026-01-15 is a Thursday (index 4).
    const activeDays = [true, true, true, true, false, true, true] as Group['activeDays'];
    const status = getGroupStatus(group({ activeDays }), usage({ usedSeconds: 900 }), NOW);
    expect(status.activeDay).toBe(false);
    expect(status.usedSeconds).toBe(900);
    expect(status.remainingSeconds).toBe(0);
    expect(status.budgetExhausted).toBe(false);
    expect(status.expired).toBe(false);
  });

  it('running bypass: budget exhausted but not expired', () => {
    const status = getGroupStatus(
      group(),
      usage({ usedSeconds: 600, bypass: { grantedSeconds: 60, remainingSeconds: 42, grantedAt: NOW - 18_000 } }),
      NOW,
    );
    expect(status.budgetExhausted).toBe(true);
    expect(status.bypassRemainingSeconds).toBe(42);
    expect(status.expired).toBe(false);
  });

  it('exhausted bypass: expired again', () => {
    const status = getGroupStatus(
      group(),
      usage({ usedSeconds: 600, bypass: { grantedSeconds: 60, remainingSeconds: 0, grantedAt: NOW - 60_000 } }),
      NOW,
    );
    expect(status.budgetExhausted).toBe(true);
    expect(status.bypassRemainingSeconds).toBeUndefined();
    expect(status.expired).toBe(true);
  });

  it('ignores a leftover bypass once the budget is no longer used up (budget raised)', () => {
    const status = getGroupStatus(
      group({ budgetMinutes: 20 }),
      usage({ usedSeconds: 600, bypass: { grantedSeconds: 60, remainingSeconds: 30, grantedAt: NOW - 30_000 } }),
      NOW,
    );
    expect(status.budgetExhausted).toBe(false);
    expect(status.bypassRemainingSeconds).toBeUndefined();
    expect(status.expired).toBe(false);
    expect(status.remainingSeconds).toBe(600);
  });

  it('budget 0: always expired on active days, bypass still possible', () => {
    const zero = group({ budgetMinutes: 0 });
    const status = getGroupStatus(zero, undefined, NOW);
    expect(status.budgetSeconds).toBe(0);
    expect(status.remainingSeconds).toBe(0);
    expect(status.budgetExhausted).toBe(true);
    expect(status.expired).toBe(true);

    const bypassed = getGroupStatus(
      zero,
      usage({ bypass: { grantedSeconds: 30, remainingSeconds: 30, grantedAt: NOW } }),
      NOW,
    );
    expect(bypassed.expired).toBe(false);
    expect(bypassed.bypassRemainingSeconds).toBe(30);
  });

  it('budget 0 on an inactive day: not expired', () => {
    const activeDays = [false, false, false, false, false, false, false] as Group['activeDays'];
    expect(getGroupStatus(group({ budgetMinutes: 0, activeDays }), undefined, NOW).expired).toBe(false);
  });

  it('treats a negative budget as 0', () => {
    expect(getGroupStatus(group({ budgetMinutes: -5 }), undefined, NOW).budgetSeconds).toBe(0);
  });
});
