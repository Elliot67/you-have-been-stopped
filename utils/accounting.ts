import { getPeriodStart } from './periods';
import { getGroupStatus, type GroupStatus } from './status';
import type { Group, GroupUsage, PageState, Settings, UsageMap } from './types';

/**
 * Pure accounting of the tracking engine (no `browser`), see `specs/technical/04-tracking-engine.md`.
 * The background keeps the in-memory state and storage I/O, and delegates every decision here.
 * Units: `usedSeconds` and `bypass.remainingSeconds` are (fractional) seconds, timestamps are epoch ms.
 */

/** Gap between two heartbeats above which the extra time is not counted (sleep, suspension). */
export const MAX_GAP_MS = 10_000;

/** `browser.windows.WINDOW_ID_NONE`: no browser window is focused. */
export const WINDOW_ID_NONE = -1;

/** What the background remembers of a tab's last heartbeat. */
export interface TabClock {
  lastHeartbeatAt: number;
  /** Groups the tab was counting for at its last heartbeat (empty when not counting). */
  countingGroupIds: string[];
}

export interface CountingInput {
  /** The tab is the active tab of its window (background's own tab state). */
  tabActive: boolean;
  tabWindowId: number | undefined;
  /** Focused window id, `WINDOW_ID_NONE` when none, `null` when the windows API is unavailable (Firefox Android). */
  focusedWindowId: number | null;
  /** From the page, only used without windows API. */
  visible: boolean;
  hasFocus: boolean;
}

/** Fixed counting rule: active tab of the focused window (desktop), or focused visible page (Android). */
export function isTabCounting(input: CountingInput): boolean {
  if (!input.tabActive) return false;
  if (input.focusedWindowId === null) return input.hasFocus && input.visible;
  return input.focusedWindowId !== WINDOW_ID_NONE && input.tabWindowId === input.focusedWindowId;
}

/**
 * Elapsed time to credit for the interval ending now: only if the tab was counting at its start. A gap longer
 * than `MAX_GAP_MS` (sleep, suspension, missed heartbeats) counts 0, and so does a clock going backward.
 */
export function getTabDeltaMs(clock: TabClock | undefined, nowMs: number): number {
  if (!clock || clock.countingGroupIds.length === 0) return 0;
  const gap = nowMs - clock.lastHeartbeatAt;
  return gap > 0 && gap <= MAX_GAP_MS ? gap : 0;
}

export function createUsage(periodStart: number, lastCountedAt: number): GroupUsage {
  return { periodStart, usedSeconds: 0, lastCountedAt };
}

/**
 * Lazy reset: the stored usage if it belongs to the current period, else a fresh usage (bypass dropped).
 * A fresh usage starts counting at the period start, so time before it never counts.
 */
export function getCurrentUsage(group: Group, usage: GroupUsage | undefined, nowMs: number): GroupUsage {
  const periodStart = getPeriodStart(nowMs, group.periodSeconds);
  if (usage && usage.periodStart === periodStart) return usage;
  return createUsage(periodStart, periodStart);
}

export interface Accounts {
  usage: UsageMap;
}

export interface AccountsUpdate extends Accounts {
  usageChanged: boolean;
}

export interface HeartbeatUpdate extends AccountsUpdate {
  /** Groups whose expired state changed or whose period was reset: other tabs matching them need a push. */
  pushGroupIds: string[];
}

/**
 * Accounts one heartbeat of one tab.
 * - `groups`: enabled groups to bring up to date (lazy reset), those the page matches now and those credited.
 * - `creditedGroupIds`: groups the tab was counting for at the start of the interval (see `TabClock`).
 * - `tabDeltaMs`: from `getTabDeltaMs`.
 * Nothing is credited when one of the credited groups is expired (time on a blocked page never counts).
 */
export function applyHeartbeat(
  groups: Group[],
  creditedGroupIds: readonly string[],
  accounts: Accounts,
  tabDeltaMs: number,
  nowMs: number,
): HeartbeatUpdate {
  const usage = { ...accounts.usage };
  let usageChanged = false;
  const pushGroupIds = new Set<string>();
  const expiredBefore = new Map(groups.map((g) => [g.id, getGroupStatus(g, accounts.usage[g.id], nowMs).expired]));

  // Lazy reset, and recovery from a clock that went backward (otherwise dedup would block counting until then).
  for (const group of groups) {
    const stored = usage[group.id];
    let current = getCurrentUsage(group, stored, nowMs);
    if (current !== stored && stored) pushGroupIds.add(group.id);
    if (current.lastCountedAt > nowMs) current = { ...current, lastCountedAt: nowMs };
    // A bypass only lives while the budget is used up: raising the budget drops it, it never comes back silently.
    if (current.bypass && !getGroupStatus(group, current, nowMs).budgetExhausted) {
      const { bypass: _dropped, ...rest } = current;
      current = rest;
    }
    if (current !== stored) {
      usage[group.id] = current;
      usageChanged = true;
    }
  }

  const credited = groups.filter((g) => creditedGroupIds.includes(g.id));
  const pageBlocked = credited.some((g) => getGroupStatus(g, usage[g.id], nowMs).expired);
  if (!pageBlocked && tabDeltaMs > 0) {
    for (const group of credited) {
      const current = usage[group.id]!;
      // Dedup across tabs: never count the same interval twice for a group.
      const deltaMs = Math.min(tabDeltaMs, nowMs - current.lastCountedAt);
      if (deltaMs <= 0) continue;
      const delta = deltaMs / 1000;
      const status = getGroupStatus(group, current, nowMs);
      const next: GroupUsage = { ...current, lastCountedAt: nowMs };
      if (status.activeDay && !status.budgetExhausted) {
        next.usedSeconds += delta;
      } else if (status.activeDay && next.bypass && status.bypassRemainingSeconds !== undefined) {
        const consumed = Math.min(delta, next.bypass.remainingSeconds);
        const remainingSeconds = next.bypass.remainingSeconds - consumed;
        if (remainingSeconds > 0) next.bypass = { ...next.bypass, remainingSeconds };
        else delete next.bypass;
      }
      usage[group.id] = next;
      usageChanged = true;
    }
  }

  for (const group of groups) {
    if (getGroupStatus(group, usage[group.id], nowMs).expired !== expiredBefore.get(group.id)) {
      pushGroupIds.add(group.id);
    }
  }
  return { usage, usageChanged, pushGroupIds: [...pushGroupIds] };
}

export interface BypassGrantUpdate extends AccountsUpdate {
  grantedGroupIds: string[];
}

/**
 * Grants `seconds` of extra time to each of `groups` that is currently expired.
 * Ignored when `seconds` is not one of the configured durations.
 */
export function applyBypassGrant(
  groups: Group[],
  accounts: Accounts,
  seconds: number,
  allowedSeconds: readonly number[],
  nowMs: number,
): BypassGrantUpdate {
  const usage = { ...accounts.usage };
  const grantedGroupIds: string[] = [];
  if (seconds > 0 && allowedSeconds.includes(seconds)) {
    for (const group of groups) {
      const current = getCurrentUsage(group, usage[group.id], nowMs);
      if (!getGroupStatus(group, current, nowMs).expired) continue;
      // `lastCountedAt = now`: the interval before the grant is never taken from the extra time.
      usage[group.id] = {
        ...current,
        lastCountedAt: nowMs,
        bypass: { grantedSeconds: seconds, remainingSeconds: seconds, grantedAt: nowMs },
      };
      grantedGroupIds.push(group.id);
    }
  }
  return { usage, usageChanged: grantedGroupIds.length > 0, grantedGroupIds };
}

/**
 * Brings usage in line with the groups after they changed (or on wake, with `previous` undefined):
 * entries of deleted groups removed, usage reset when a group's period changed.
 */
export function reconcileGroups(
  previous: Group[] | undefined,
  groups: Group[],
  accounts: Accounts,
  nowMs: number,
): AccountsUpdate {
  const usage = { ...accounts.usage };
  let usageChanged = false;
  const ids = new Set(groups.map((g) => g.id));
  for (const id of Object.keys(usage)) {
    if (!ids.has(id)) {
      delete usage[id];
      usageChanged = true;
    }
  }
  for (const group of groups) {
    const before = previous?.find((g) => g.id === group.id);
    if (before && before.periodSeconds !== group.periodSeconds && usage[group.id]) {
      usage[group.id] = createUsage(getPeriodStart(nowMs, group.periodSeconds), nowMs);
      usageChanged = true;
    }
  }
  return { usage, usageChanged };
}

type DisplaySettings = Pick<Settings, 'bypassDurationsSeconds' | 'showTimer' | 'timerCorner'>;

function displaySettings(settings: Settings): DisplaySettings {
  return {
    bypassDurationsSeconds: settings.bypassDurationsSeconds,
    showTimer: settings.showTimer,
    timerCorner: settings.timerCorner,
  };
}

/**
 * State of a page matching `groups` (enabled matching groups, in group order).
 * The most constrained group (smallest remaining time) is chosen among groups on an active day when there is one,
 * since the others never block today. `counting` means time is actually going down on this page.
 */
export function buildPageState(
  groups: Group[],
  usage: UsageMap,
  settings: Settings,
  tabCounting: boolean,
  nowMs: number,
): PageState {
  if (groups.length === 0) {
    return {
      computedAt: nowMs,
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
      ...displaySettings(settings),
    };
  }
  const entries = groups.map((group) => ({ group, status: getGroupStatus(group, usage[group.id], nowMs) }));
  const expiredEntries = entries.filter((e) => e.status.expired);
  const expired = expiredEntries.length > 0;
  const activeEntries = entries.filter((e) => e.status.activeDay);
  const candidates = activeEntries.length > 0 ? activeEntries : entries;
  const constrained = candidates.reduce((min, e) =>
    e.status.remainingSeconds < min.status.remainingSeconds ? e : min,
  );
  const bypasses = entries.map((e) => e.status.bypassRemainingSeconds).filter((s): s is number => s !== undefined);
  const state: PageState = {
    computedAt: nowMs,
    tracked: true,
    groups: groups.map((g) => ({ id: g.id, name: g.name })),
    counting: tabCounting && !expired && activeEntries.length > 0,
    remainingSeconds: constrained.status.remainingSeconds,
    usedSeconds: constrained.status.usedSeconds,
    budgetSeconds: constrained.status.budgetSeconds,
    resetsAt: constrained.status.resetsAt,
    expired,
    blockMode: getBlockMode(expiredEntries),
    expiredGroupIds: expiredEntries.map((e) => e.group.id),
    ...displaySettings(settings),
  };
  if (bypasses.length > 0) state.bypassRemainingSeconds = Math.min(...bypasses);
  return state;
}

function getBlockMode(expiredEntries: { group: Group; status: GroupStatus }[]): PageState['blockMode'] {
  if (expiredEntries.length === 0) return 'overlay';
  const modes = new Set(expiredEntries.map((e) => e.group.blockMode));
  if (modes.has('page')) return 'page';
  return modes.has('overlay') ? 'overlay' : 'grayscale';
}
