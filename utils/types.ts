/** Sunday first, like `Date#getDay()`. */
export type Weekdays = [boolean, boolean, boolean, boolean, boolean, boolean, boolean];

/** Periods up to 12 h divide a day, so they stay aligned on local midnight (2 h: 00:00, 02:00, 04:00...). */
export type PeriodSeconds = 1800 | 3600 | 7200 | 10800 | 14400 | 21600 | 28800 | 43200 | 86400 | 604800;
export const PERIODS: readonly PeriodSeconds[] = [1800, 3600, 7200, 10800, 14400, 21600, 28800, 43200, 86400, 604800];

/** `page`: the tab goes to the extension's blocked page (fallback for sites that break the blocking screen). */
export type BlockMode = 'overlay' | 'grayscale' | 'page';
export const BLOCK_MODES: readonly BlockMode[] = ['overlay', 'grayscale', 'page'];

export type TimerCorner = 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left';
export const TIMER_CORNERS: readonly TimerCorner[] = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];

export interface Group {
  id: string; // crypto.randomUUID()
  name: string;
  enabled: boolean;
  sites: string; // raw text, source of truth (like LeechBlock)
  budgetMinutes: number; // >= 0, total minutes (UI edits it as hours + minutes)
  periodSeconds: PeriodSeconds;
  activeDays: Weekdays;
  blockMode: BlockMode;
}

export interface Settings {
  matchAllSubdomains: boolean;
  bypassDurationsSeconds: number[];
  showTimer: boolean;
  timerCorner: TimerCorner;
}

export interface Bypass {
  grantedSeconds: number;
  remainingSeconds: number;
  grantedAt: number; // epoch ms
}

export interface GroupUsage {
  periodStart: number; // epoch ms of the period this usage belongs to
  usedSeconds: number; // budget consumption (excluding bypass)
  lastCountedAt: number; // epoch ms, dedup and gap capping
  bypass?: Bypass;
}

export type UsageMap = Record<string, GroupUsage>;

/** State of a page, computed by the background, rendered by the content script and the popup. */
export interface PageState {
  /** Background time (epoch ms) when this state was computed: a page never applies an older state over a newer one. */
  computedAt: number;
  tracked: boolean;
  groups: { id: string; name: string }[];
  counting: boolean;
  remainingSeconds: number; // smallest across matching groups, bypass excluded
  usedSeconds: number; // of the most constrained group
  budgetSeconds: number; // of the most constrained group
  resetsAt: number; // epoch ms, end of the period of the most constrained group
  expired: boolean;
  blockMode: BlockMode; // across expired groups: 'page' wins, then 'overlay'
  expiredGroupIds: string[];
  bypassRemainingSeconds?: number; // smallest running bypass across matching groups whose budget is used up
  // display settings needed in the page
  bypassDurationsSeconds: number[];
  showTimer: boolean;
  timerCorner: TimerCorner;
}

export const DEFAULT_SETTINGS: Settings = {
  matchAllSubdomains: false,
  bypassDurationsSeconds: [30, 60, 300],
  showTimer: true,
  timerCorner: 'top-left',
};

export function createGroup(overrides: Partial<Group> = {}): Group {
  return {
    id: crypto.randomUUID(),
    name: '',
    enabled: true,
    sites: '',
    budgetMinutes: 15,
    periodSeconds: 86400,
    activeDays: [true, true, true, true, true, true, true],
    blockMode: 'overlay',
    ...overrides,
  };
}

export const UNTRACKED_STATE_BASE: Omit<
  PageState,
  'computedAt' | 'bypassDurationsSeconds' | 'showTimer' | 'timerCorner'
> = {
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
};
