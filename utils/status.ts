import { getPeriodEnd, getPeriodStart, isActiveDay } from './periods';
import type { Group, GroupUsage } from './types';

/** Read-only view of a group in the current period, shared by the background and the extension pages. */
export interface GroupStatus {
  usedSeconds: number; // budget consumption in the current period (0 if the stored usage is from an older period)
  budgetSeconds: number;
  remainingSeconds: number; // max(0, budget - used), bypass excluded
  activeDay: boolean;
  /** Budget used up on an active day (whether or not a bypass is running). */
  budgetExhausted: boolean;
  bypassRemainingSeconds?: number; // running bypass in the current period, only when > 0
  /** Blocked: budget exhausted and no running bypass. */
  expired: boolean;
  periodStart: number;
  resetsAt: number;
}

export function getGroupStatus(group: Group, usage: GroupUsage | undefined, nowMs: number): GroupStatus {
  const periodStart = getPeriodStart(nowMs, group.periodSeconds);
  const current = usage && usage.periodStart === periodStart ? usage : undefined;
  const usedSeconds = current?.usedSeconds ?? 0;
  const budgetSeconds = Math.max(0, group.budgetMinutes) * 60;
  const activeDay = isActiveDay(group, nowMs);
  const budgetExhausted = activeDay && usedSeconds >= budgetSeconds;
  const bypassRemaining = current?.bypass?.remainingSeconds ?? 0;
  const bypassRunning = budgetExhausted && bypassRemaining > 0;
  return {
    usedSeconds,
    budgetSeconds,
    remainingSeconds: Math.max(0, budgetSeconds - usedSeconds),
    activeDay,
    budgetExhausted,
    bypassRemainingSeconds: bypassRunning ? bypassRemaining : undefined,
    expired: budgetExhausted && !bypassRunning,
    periodStart,
    resetsAt: getPeriodEnd(nowMs, group.periodSeconds),
  };
}
