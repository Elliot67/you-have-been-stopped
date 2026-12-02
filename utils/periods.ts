import type { Group } from './types';

/**
 * Start of the period containing `nowMs`, in epoch ms.
 * Port of LeechBlock's `getTimePeriodStart(now, limitPeriod, limitOffset)` (common.js) with `limitOffset = 0`.
 * Local time: 1 h → on the hour, 12 h → 00:00 / 12:00, 1 day → midnight, 1 week → Sunday midnight.
 */
export function getPeriodStart(nowMs: number, periodSeconds: number): number {
  const now = Math.floor(nowMs / 1000);
  let periodStart = now - (now % periodSeconds);
  if (periodSeconds > 3600) {
    // Adjust for the local timezone (offset at `now`, like LeechBlock), then start weeks on Sunday.
    periodStart += new Date(now * 1000).getTimezoneOffset() * 60;
    if (periodSeconds === 604800) periodStart -= 345600; // epoch is a Thursday
    while (periodStart > now) periodStart -= periodSeconds;
    while (periodStart + periodSeconds <= now) periodStart += periodSeconds;
  }
  return periodStart * 1000;
}

/** End of the period containing `nowMs` (= start of the next one), in epoch ms. */
export function getPeriodEnd(nowMs: number, periodSeconds: number): number {
  return getPeriodStart(nowMs, periodSeconds) + periodSeconds * 1000;
}

/** Whether the limit applies on the local day of `nowMs`. */
export function isActiveDay(group: Pick<Group, 'activeDays'>, nowMs: number): boolean {
  return group.activeDays[new Date(nowMs).getDay()] ?? false;
}
