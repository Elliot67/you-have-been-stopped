import { describe, expect, it } from 'vitest';
import { getPeriodEnd, getPeriodStart, isActiveDay } from './periods';
import type { PeriodSeconds, Weekdays } from './types';

const HOUR = 3600;
const HALF_DAY = 43200;
const DAY = 86400;
const WEEK = 604800;

/** Local time in the test timezone (Europe/Paris), month 1-based. */
function local(year: number, month: number, day: number, hours = 0, minutes = 0, seconds = 0, ms = 0): number {
  return new Date(year, month - 1, day, hours, minutes, seconds, ms).getTime();
}

function utc(year: number, month: number, day: number, hours = 0, minutes = 0): number {
  return Date.UTC(year, month - 1, day, hours, minutes);
}

describe('test timezone', () => {
  it('is Europe/Paris (UTC+1 in winter, UTC+2 in summer)', () => {
    expect(new Date(local(2026, 1, 15)).getTimezoneOffset()).toBe(-60);
    expect(new Date(local(2026, 7, 15)).getTimezoneOffset()).toBe(-120);
  });
});

describe('getPeriodStart / getPeriodEnd', () => {
  it('1 hour: on the hour', () => {
    const now = local(2026, 1, 15, 10, 37, 12, 345);
    expect(getPeriodStart(now, HOUR)).toBe(local(2026, 1, 15, 10));
    expect(getPeriodEnd(now, HOUR)).toBe(local(2026, 1, 15, 11));
  });

  it('30 minutes: on the hour and the half hour', () => {
    expect(getPeriodStart(local(2026, 1, 15, 10, 29, 59), 1800)).toBe(local(2026, 1, 15, 10));
    expect(getPeriodStart(local(2026, 1, 15, 10, 30), 1800)).toBe(local(2026, 1, 15, 10, 30));
    expect(getPeriodEnd(local(2026, 1, 15, 10, 45), 1800)).toBe(local(2026, 1, 15, 11));
  });

  it('2, 3, 4, 6 and 8 hours: aligned on local midnight, in winter and summer time', () => {
    for (const month of [1, 7]) {
      expect(getPeriodStart(local(2026, month, 15, 1, 59), 7200)).toBe(local(2026, month, 15, 0));
      expect(getPeriodStart(local(2026, month, 15, 3, 10), 7200)).toBe(local(2026, month, 15, 2));
      expect(getPeriodStart(local(2026, month, 15, 5), 10800)).toBe(local(2026, month, 15, 3));
      expect(getPeriodStart(local(2026, month, 15, 23), 14400)).toBe(local(2026, month, 15, 20));
      expect(getPeriodStart(local(2026, month, 15, 17), 21600)).toBe(local(2026, month, 15, 12));
      expect(getPeriodStart(local(2026, month, 15, 7, 59), 28800)).toBe(local(2026, month, 15, 0));
      expect(getPeriodEnd(local(2026, month, 15, 8), 28800)).toBe(local(2026, month, 15, 16));
    }
  });

  it('12 hours: 00:00 and 12:00', () => {
    expect(getPeriodStart(local(2026, 1, 15, 9), HALF_DAY)).toBe(local(2026, 1, 15, 0));
    expect(getPeriodEnd(local(2026, 1, 15, 9), HALF_DAY)).toBe(local(2026, 1, 15, 12));
    expect(getPeriodStart(local(2026, 1, 15, 23, 59, 59), HALF_DAY)).toBe(local(2026, 1, 15, 12));
    expect(getPeriodEnd(local(2026, 1, 15, 23, 59, 59), HALF_DAY)).toBe(local(2026, 1, 16, 0));
    expect(getPeriodStart(local(2026, 7, 15, 13), HALF_DAY)).toBe(local(2026, 7, 15, 12));
  });

  it('1 day: local midnight, in winter and in summer', () => {
    expect(getPeriodStart(local(2026, 1, 15, 15), DAY)).toBe(local(2026, 1, 15));
    expect(getPeriodEnd(local(2026, 1, 15, 15), DAY)).toBe(local(2026, 1, 16));
    expect(getPeriodStart(local(2026, 7, 15, 0, 30), DAY)).toBe(local(2026, 7, 15));
    expect(getPeriodEnd(local(2026, 7, 15, 23, 30), DAY)).toBe(local(2026, 7, 16));
  });

  it('1 day: crosses years', () => {
    expect(getPeriodStart(local(2026, 12, 31, 23, 59), DAY)).toBe(local(2026, 12, 31));
    expect(getPeriodEnd(local(2026, 12, 31, 23, 59), DAY)).toBe(local(2027, 1, 1));
  });

  it('1 week: Sunday midnight', () => {
    // 2026-01-15 is a Thursday, the week started on Sunday 2026-01-11.
    expect(getPeriodStart(local(2026, 1, 15, 12), WEEK)).toBe(local(2026, 1, 11));
    expect(getPeriodEnd(local(2026, 1, 15, 12), WEEK)).toBe(local(2026, 1, 18));
    // Saturday late evening still belongs to the week that started the previous Sunday.
    expect(getPeriodStart(local(2026, 1, 17, 23, 59), WEEK)).toBe(local(2026, 1, 11));
    // Summer week, starting on Sunday 2026-07-12.
    expect(getPeriodStart(local(2026, 7, 15, 12), WEEK)).toBe(local(2026, 7, 12));
    expect(getPeriodEnd(local(2026, 7, 15, 12), WEEK)).toBe(local(2026, 7, 19));
  });

  it.each([
    [HOUR, local(2026, 1, 15, 10)],
    [HALF_DAY, local(2026, 1, 15, 12)],
    [DAY, local(2026, 1, 15)],
    [WEEK, local(2026, 1, 11)],
  ] as [PeriodSeconds, number][])('period %d: a boundary starts a new period', (period, boundary) => {
    expect(getPeriodStart(boundary, period)).toBe(boundary);
    expect(getPeriodEnd(boundary - 1, period)).toBe(boundary);
    expect(getPeriodStart(boundary - 1, period)).toBe(boundary - period * 1000);
  });

  it('always returns a period containing now, aligned on local time outside DST days', () => {
    const periods: PeriodSeconds[] = [HOUR, HALF_DAY, DAY, WEEK];
    const dstDays = [local(2026, 3, 29), local(2026, 10, 25)];
    for (let now = local(2026, 1, 1, 0, 17); now < local(2027, 1, 1); now += 3 * HOUR * 1000 + 61_000) {
      for (const period of periods) {
        const start = getPeriodStart(now, period);
        const end = getPeriodEnd(now, period);
        expect(start).toBeLessThanOrEqual(now);
        expect(end).toBeGreaterThan(now);
        expect(end - start).toBe(period * 1000);
        const date = new Date(start);
        expect(date.getMinutes()).toBe(0);
        expect(date.getSeconds()).toBe(0);
        const nearDst = dstDays.some((d) => Math.abs(now - d) < 8 * DAY * 1000);
        if (period >= DAY && !nearDst) expect(date.getHours()).toBe(0);
        if (period === WEEK && !nearDst) expect(date.getDay()).toBe(0);
        if (period === HALF_DAY && !nearDst) expect(date.getHours() % 12).toBe(0);
      }
    }
  });

  describe('DST, spring forward (Sunday 2026-03-29, 02:00 CET -> 03:00 CEST)', () => {
    it('1 hour: on the hour on both sides of the gap', () => {
      expect(getPeriodStart(local(2026, 3, 29, 1, 30), HOUR)).toBe(utc(2026, 3, 29, 0)); // 01:00 CET
      expect(getPeriodEnd(local(2026, 3, 29, 1, 30), HOUR)).toBe(utc(2026, 3, 29, 1)); // 03:00 CEST
      expect(getPeriodStart(local(2026, 3, 29, 3, 30), HOUR)).toBe(local(2026, 3, 29, 3));
    });

    it('1 day: midnight before the change', () => {
      expect(getPeriodStart(local(2026, 3, 29, 1, 30), DAY)).toBe(local(2026, 3, 29));
    });

    it('1 day: like LeechBlock, uses the offset at now, so the start moves one hour back after the change', () => {
      // Offset at now is UTC+2, while midnight was UTC+1: the period starts at 23:00 CET the day before.
      expect(getPeriodStart(local(2026, 3, 29, 10), DAY)).toBe(local(2026, 3, 28, 23));
      // ...and ends at the right midnight.
      expect(getPeriodEnd(local(2026, 3, 29, 10), DAY)).toBe(local(2026, 3, 30));
    });

    it('1 day: back to local midnight the next day', () => {
      expect(getPeriodStart(local(2026, 3, 30, 0, 30), DAY)).toBe(local(2026, 3, 30));
      expect(getPeriodEnd(local(2026, 3, 30, 0, 30), DAY)).toBe(local(2026, 3, 31));
    });

    it('12 hours: noon is right after the change', () => {
      expect(getPeriodStart(local(2026, 3, 29, 13), HALF_DAY)).toBe(local(2026, 3, 29, 12));
      expect(getPeriodEnd(local(2026, 3, 29, 13), HALF_DAY)).toBe(local(2026, 3, 30));
    });

    it('1 week: the week containing the change ends on the right Sunday midnight', () => {
      expect(getPeriodStart(local(2026, 3, 28, 12), WEEK)).toBe(local(2026, 3, 22));
      expect(getPeriodEnd(local(2026, 4, 1, 12), WEEK)).toBe(local(2026, 4, 5));
      expect(getPeriodStart(local(2026, 4, 6, 12), WEEK)).toBe(local(2026, 4, 5));
    });
  });

  describe('DST, fall back (Sunday 2026-10-25, 03:00 CEST -> 02:00 CET)', () => {
    it('1 hour: both 02:00 hours are distinct periods', () => {
      const firstTwoAm = utc(2026, 10, 25, 0); // 02:00 CEST
      const secondTwoAm = utc(2026, 10, 25, 1); // 02:00 CET
      expect(getPeriodStart(firstTwoAm + 30 * 60_000, HOUR)).toBe(firstTwoAm);
      expect(getPeriodEnd(firstTwoAm + 30 * 60_000, HOUR)).toBe(secondTwoAm);
      expect(getPeriodStart(secondTwoAm + 30 * 60_000, HOUR)).toBe(secondTwoAm);
    });

    it('1 day: midnight before the change', () => {
      expect(getPeriodStart(utc(2026, 10, 24, 23, 30), DAY)).toBe(local(2026, 10, 25)); // 01:30 CEST
    });

    it('1 day: like LeechBlock, uses the offset at now, so the start moves one hour forward after the change', () => {
      // Offset at now is UTC+1, while midnight was UTC+2: the period starts at 01:00 CEST.
      expect(getPeriodStart(local(2026, 10, 25, 10), DAY)).toBe(utc(2026, 10, 24, 23));
      expect(getPeriodEnd(local(2026, 10, 25, 10), DAY)).toBe(local(2026, 10, 26));
    });

    it('1 day: back to local midnight the next day', () => {
      expect(getPeriodStart(local(2026, 10, 26, 0, 30), DAY)).toBe(local(2026, 10, 26));
      expect(getPeriodEnd(local(2026, 10, 26, 0, 30), DAY)).toBe(local(2026, 10, 27));
    });

    it('1 week: the week containing the change ends on the right Sunday midnight', () => {
      expect(getPeriodStart(local(2026, 10, 24, 12), WEEK)).toBe(local(2026, 10, 18));
      expect(getPeriodEnd(local(2026, 10, 28, 12), WEEK)).toBe(local(2026, 11, 1));
      expect(getPeriodStart(local(2026, 11, 2, 12), WEEK)).toBe(local(2026, 11, 1));
    });
  });
});

describe('isActiveDay', () => {
  const only = (day: number): Weekdays => [0, 1, 2, 3, 4, 5, 6].map((d) => d === day) as Weekdays;

  it('uses the local day, Sunday first', () => {
    // 2026-01-11 is a Sunday, 2026-01-12 a Monday, 2026-01-17 a Saturday.
    expect(isActiveDay({ activeDays: only(0) }, local(2026, 1, 11, 12))).toBe(true);
    expect(isActiveDay({ activeDays: only(0) }, local(2026, 1, 12, 12))).toBe(false);
    expect(isActiveDay({ activeDays: only(1) }, local(2026, 1, 12, 12))).toBe(true);
    expect(isActiveDay({ activeDays: only(6) }, local(2026, 1, 17, 23, 59))).toBe(true);
  });

  it('uses the local day, not the UTC day', () => {
    // Sunday 00:30 in Paris is still Saturday in UTC.
    expect(isActiveDay({ activeDays: only(0) }, local(2026, 1, 11, 0, 30))).toBe(true);
    expect(isActiveDay({ activeDays: only(6) }, local(2026, 1, 11, 0, 30))).toBe(false);
  });

  it('is never active without active days, always with all of them', () => {
    const none: Weekdays = [false, false, false, false, false, false, false];
    const all: Weekdays = [true, true, true, true, true, true, true];
    for (let day = 11; day <= 17; day++) {
      expect(isActiveDay({ activeDays: none }, local(2026, 1, day, 12))).toBe(false);
      expect(isActiveDay({ activeDays: all }, local(2026, 1, day, 12))).toBe(true);
    }
  });
});
