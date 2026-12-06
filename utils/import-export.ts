import {
  BLOCK_MODES,
  DEFAULT_SETTINGS,
  PERIODS,
  TIMER_CORNERS,
  createGroup,
  type BlockMode,
  type Group,
  type PeriodSeconds,
  type Settings,
  type TimerCorner,
  type Weekdays,
} from './types';

/**
 * Import / export of groups and settings (usage is never exported).
 * Format: `{ "app": "you-have-been-stopped", "version": 1, "groups": [...], "settings": {...} }`.
 */
export const EXPORT_APP_ID = 'you-have-been-stopped';
export const EXPORT_VERSION = 1;

export interface ExportFile {
  app: typeof EXPORT_APP_ID;
  version: number;
  groups: Group[];
  settings: Settings;
}

export function buildExport(groups: Group[], settings: Settings): ExportFile {
  return {
    app: EXPORT_APP_ID,
    version: EXPORT_VERSION,
    groups: groups.map((group) => ({ ...group, activeDays: [...group.activeDays] as Weekdays })),
    settings: { ...DEFAULT_SETTINGS, ...settings, bypassDurationsSeconds: [...settings.bypassDurationsSeconds] },
  };
}

/** `you-have-been-stopped-2026-12-02.json`, local date. */
export function exportFileName(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${EXPORT_APP_ID}-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

export type ImportError = 'invalidJson' | 'notAnExport' | 'newerVersion' | 'invalidGroups' | 'invalidSettings';

export type ImportResult = { ok: true; groups: Group[]; settings: Settings } | { ok: false; error: ImportError };

/** Upper bound for a bypass duration (1 day), to reject absurd values. */
export const MAX_BYPASS_SECONDS = 86400;
/** At most this many bypass buttons on the blocking screen. */
export const MAX_BYPASS_DURATIONS = 5;

/**
 * Parses and validates an export file. Missing fields get their default values and missing or duplicate ids
 * are regenerated; a field with a wrong type or value rejects the whole file. Unknown fields are dropped.
 */
export function parseImport(text: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'invalidJson' };
  }
  if (!isObject(data) || data.app !== EXPORT_APP_ID) return { ok: false, error: 'notAnExport' };
  if (typeof data.version !== 'number' || !Number.isInteger(data.version) || data.version < 1) {
    return { ok: false, error: 'notAnExport' };
  }
  if (data.version > EXPORT_VERSION) return { ok: false, error: 'newerVersion' };
  const migrated = migrate(data, data.version);

  if (!Array.isArray(migrated.groups)) return { ok: false, error: 'invalidGroups' };
  const groups: Group[] = [];
  const seenIds = new Set<string>();
  for (const raw of migrated.groups) {
    const group = parseGroup(raw);
    if (!group) return { ok: false, error: 'invalidGroups' };
    if (seenIds.has(group.id)) group.id = crypto.randomUUID();
    seenIds.add(group.id);
    groups.push(group);
  }

  const settings = parseSettings(migrated.settings);
  if (!settings) return { ok: false, error: 'invalidSettings' };

  return { ok: true, groups, settings };
}

/** Upgrades an older export to the current format. Only version 1 exists for now. */
function migrate(data: Record<string, unknown>, _version: number): Record<string, unknown> {
  return data;
}

/** Same bound as the budget inputs (168 h 59 min). */
export const MAX_BUDGET_MINUTES = 168 * 60 + 59;
const VALID_ID = /^[A-Za-z0-9_-]{1,64}$/;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseGroup(raw: unknown): Group | undefined {
  if (!isObject(raw)) return undefined;
  const group = createGroup();

  if (raw.id !== undefined) {
    if (typeof raw.id !== 'string') return undefined;
    // Ids are used as object keys: anything unusual (e.g. "__proto__", "constructor") is regenerated.
    if (VALID_ID.test(raw.id) && !(raw.id in Object.prototype)) group.id = raw.id;
  }
  if (raw.name !== undefined) {
    if (typeof raw.name !== 'string') return undefined;
    group.name = raw.name;
  }
  if (raw.enabled !== undefined) {
    if (typeof raw.enabled !== 'boolean') return undefined;
    group.enabled = raw.enabled;
  }
  if (raw.sites !== undefined) {
    if (typeof raw.sites !== 'string') return undefined;
    group.sites = raw.sites;
  }
  if (raw.budgetMinutes !== undefined) {
    if (typeof raw.budgetMinutes !== 'number' || !Number.isFinite(raw.budgetMinutes) || raw.budgetMinutes < 0) {
      return undefined;
    }
    group.budgetMinutes = Math.min(MAX_BUDGET_MINUTES, Math.round(raw.budgetMinutes));
  }
  if (raw.periodSeconds !== undefined) {
    if (!PERIODS.includes(raw.periodSeconds as PeriodSeconds)) return undefined;
    group.periodSeconds = raw.periodSeconds as PeriodSeconds;
  }
  if (raw.activeDays !== undefined) {
    const days = raw.activeDays;
    if (!Array.isArray(days) || days.length !== 7 || !days.every((day) => typeof day === 'boolean')) return undefined;
    group.activeDays = [...days] as Weekdays;
  }
  if (raw.blockMode !== undefined) {
    if (!BLOCK_MODES.includes(raw.blockMode as BlockMode)) return undefined;
    group.blockMode = raw.blockMode as BlockMode;
  }
  return group;
}

function parseSettings(raw: unknown): Settings | undefined {
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    bypassDurationsSeconds: [...DEFAULT_SETTINGS.bypassDurationsSeconds],
  };
  if (raw === undefined) return settings;
  if (!isObject(raw)) return undefined;

  if (raw.matchAllSubdomains !== undefined) {
    if (typeof raw.matchAllSubdomains !== 'boolean') return undefined;
    settings.matchAllSubdomains = raw.matchAllSubdomains;
  }
  if (raw.bypassDurationsSeconds !== undefined) {
    const durations = normalizeBypassDurations(raw.bypassDurationsSeconds);
    if (!durations) return undefined;
    settings.bypassDurationsSeconds = durations;
  }
  if (raw.showTimer !== undefined) {
    if (typeof raw.showTimer !== 'boolean') return undefined;
    settings.showTimer = raw.showTimer;
  }
  if (raw.timerCorner !== undefined) {
    if (!TIMER_CORNERS.includes(raw.timerCorner as TimerCorner)) return undefined;
    settings.timerCorner = raw.timerCorner as TimerCorner;
  }
  return settings;
}

/**
 * List of 0 to MAX_BYPASS_DURATIONS whole seconds in 1..MAX_BYPASS_SECONDS, sorted ascending, without duplicates.
 * An empty list is valid: the blocking screen then offers no extra time.
 */
export function normalizeBypassDurations(value: unknown): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const durations = new Set<number>();
  for (const item of value) {
    if (typeof item !== 'number' || !Number.isFinite(item)) return undefined;
    const seconds = Math.round(item);
    if (seconds < 1 || seconds > MAX_BYPASS_SECONDS) return undefined;
    durations.add(seconds);
  }
  if (durations.size > MAX_BYPASS_DURATIONS) return undefined;
  return [...durations].sort((a, b) => a - b);
}
