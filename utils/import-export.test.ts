import { describe, expect, it } from 'vitest';
import { buildExport, exportFileName, normalizeBypassDurations, parseImport } from './import-export';
import { DEFAULT_SETTINGS, createGroup, type Settings } from './types';

const settings: Settings = {
  matchAllSubdomains: true,
  bypassDurationsSeconds: [10, 120],
  showTimer: false,
  timerCorner: 'bottom-right',
};

function file(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({ app: 'you-have-been-stopped', version: 1, groups: [], settings: {}, ...overrides });
}

describe('buildExport', () => {
  it('builds the export format and round-trips through parseImport', () => {
    const groups = [
      createGroup({ name: 'Social', sites: 'reddit.com\nx.com', budgetMinutes: 90, periodSeconds: 3600 }),
      createGroup({ name: 'Video', blockMode: 'grayscale', activeDays: [false, true, true, true, true, true, false] }),
      createGroup({ name: 'News', blockMode: 'page' }),
    ];
    const exported = buildExport(groups, settings);
    expect(exported.app).toBe('you-have-been-stopped');
    expect(exported.version).toBe(1);

    const result = parseImport(JSON.stringify(exported));
    expect(result).toEqual({ ok: true, groups, settings });
  });

  it('does not share arrays with the source', () => {
    const group = createGroup();
    const exported = buildExport([group], settings);
    expect(exported.groups[0]!.activeDays).not.toBe(group.activeDays);
    expect(exported.settings.bypassDurationsSeconds).not.toBe(settings.bypassDurationsSeconds);
  });
});

describe('exportFileName', () => {
  it('uses the local date', () => {
    expect(exportFileName(new Date(2026, 0, 5, 23, 30))).toBe('you-have-been-stopped-2026-01-05.json');
  });
});

describe('parseImport', () => {
  it('rejects invalid JSON', () => {
    expect(parseImport('{nope')).toEqual({ ok: false, error: 'invalidJson' });
  });

  it('rejects files from another app or without a valid version', () => {
    expect(parseImport(file({ app: 'leechblock' }))).toEqual({ ok: false, error: 'notAnExport' });
    expect(parseImport('[]')).toEqual({ ok: false, error: 'notAnExport' });
    expect(parseImport(file({ version: '1' }))).toEqual({ ok: false, error: 'notAnExport' });
    expect(parseImport(file({ version: 0 }))).toEqual({ ok: false, error: 'notAnExport' });
  });

  it('rejects files from a newer version', () => {
    expect(parseImport(file({ version: 2 }))).toEqual({ ok: false, error: 'newerVersion' });
  });

  it('requires a groups array', () => {
    expect(parseImport(file({ groups: undefined }))).toEqual({ ok: false, error: 'invalidGroups' });
    expect(parseImport(file({ groups: {} }))).toEqual({ ok: false, error: 'invalidGroups' });
  });

  it('accepts an empty groups list', () => {
    expect(parseImport(file())).toEqual({ ok: true, groups: [], settings: DEFAULT_SETTINGS });
  });

  it('fills missing group fields with defaults and regenerates missing ids', () => {
    const result = parseImport(file({ groups: [{ name: 'News' }, { id: '', sites: 'lemonde.fr' }] }));
    if (!result.ok) throw new Error(result.error);
    const news = result.groups[0]!;
    const other = result.groups[1]!;
    expect(news).toMatchObject({
      name: 'News',
      enabled: true,
      sites: '',
      budgetMinutes: 15,
      periodSeconds: 86400,
      activeDays: [true, true, true, true, true, true, true],
      blockMode: 'overlay',
    });
    expect(news.id).toMatch(/\S/);
    expect(other.id).toMatch(/\S/);
    expect(other.id).not.toBe(news.id);
    expect(other.sites).toBe('lemonde.fr');
  });

  it('regenerates duplicate ids and drops unknown fields', () => {
    const result = parseImport(file({ groups: [{ id: 'a', extra: 1 }, { id: 'a' }] }));
    if (!result.ok) throw new Error(result.error);
    expect(result.groups[0]!.id).toBe('a');
    expect(result.groups[1]!.id).not.toBe('a');
    expect(result.groups[0]!).not.toHaveProperty('extra');
  });

  it('rounds budgets', () => {
    const result = parseImport(file({ groups: [{ budgetMinutes: 14.6 }] }));
    expect(result.ok && result.groups[0]!.budgetMinutes).toBe(15);
  });

  it.each([
    ['a non-object group', 'x'],
    ['a non-string id', { id: 3 }],
    ['a non-string name', { name: null }],
    ['a non-boolean enabled', { enabled: 'yes' }],
    ['non-string sites', { sites: ['a.com'] }],
    ['a negative budget', { budgetMinutes: -1 }],
    ['a non-finite budget', { budgetMinutes: '15' }],
    ['an unknown period', { periodSeconds: 5400 }],
    ['active days of the wrong length', { activeDays: [true, true] }],
    ['non-boolean active days', { activeDays: [1, 1, 1, 1, 1, 1, 1] }],
    ['an unknown block mode', { blockMode: 'redirect' }],
  ])('rejects %s', (_label, group) => {
    expect(parseImport(file({ groups: [group] }))).toEqual({ ok: false, error: 'invalidGroups' });
  });

  it('fills missing settings with defaults', () => {
    expect(parseImport(file({ settings: undefined }))).toMatchObject({ ok: true, settings: DEFAULT_SETTINGS });
    expect(parseImport(file({ settings: { showTimer: false } }))).toMatchObject({
      ok: true,
      settings: { ...DEFAULT_SETTINGS, showTimer: false },
    });
  });

  it('sorts and dedupes bypass durations', () => {
    const result = parseImport(file({ settings: { bypassDurationsSeconds: [300, 30, 30.2, 60] } }));
    expect(result.ok && result.settings.bypassDurationsSeconds).toEqual([30, 60, 300]);
  });

  it.each([
    ['non-object settings', 'x'],
    ['a non-boolean matchAllSubdomains', { matchAllSubdomains: 1 }],
    ['more than 5 bypass durations', { bypassDurationsSeconds: [1, 2, 3, 4, 5, 6] }],
    ['a zero bypass duration', { bypassDurationsSeconds: [0] }],
    ['a too long bypass duration', { bypassDurationsSeconds: [86401] }],
    ['a non-number bypass duration', { bypassDurationsSeconds: ['30'] }],
    ['a non-boolean showTimer', { showTimer: 'on' }],
    ['an unknown timer corner', { timerCorner: 'center' }],
  ])('rejects %s', (_label, value) => {
    expect(parseImport(file({ settings: value }))).toEqual({ ok: false, error: 'invalidSettings' });
  });
});

describe('normalizeBypassDurations', () => {
  it('accepts whole seconds between 1 s and 1 day', () => {
    expect(normalizeBypassDurations([86400, 1])).toEqual([1, 86400]);
    expect(normalizeBypassDurations('30')).toBeUndefined();
    expect(normalizeBypassDurations([NaN])).toBeUndefined();
  });
});

describe('parseImport hardening', () => {
  it('regenerates ids that are not plain identifiers', () => {
    const result = parseImport(
      file({ groups: [{ id: '__proto__' }, { id: 'constructor' }, { id: 'a b' }, { id: 'ok-1' }] }),
    );
    if (!result.ok) throw new Error(result.error);
    const ids = result.groups.map((g) => g.id);
    expect(ids[3]).toBe('ok-1');
    for (const id of ids.slice(0, 3)) expect(id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('caps the budget at the form maximum (168 h 59 min)', () => {
    const result = parseImport(file({ groups: [{ budgetMinutes: 20000 }, { budgetMinutes: 1e308 }] }));
    if (!result.ok) throw new Error(result.error);
    expect(result.groups.map((g) => g.budgetMinutes)).toEqual([10139, 10139]);
  });
});

describe('bypass durations', () => {
  it('accepts an empty list (no extra time offered) and up to 5 durations', () => {
    expect(normalizeBypassDurations([])).toEqual([]);
    expect(normalizeBypassDurations([5, 4, 3, 2, 1])).toEqual([1, 2, 3, 4, 5]);
    expect(normalizeBypassDurations([1, 2, 3, 4, 5, 6])).toBeUndefined();
  });
});
