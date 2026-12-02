import { afterEach, describe, expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';
import { readLocale } from '../tests/locales';
import { createGroup } from './types';
import type { Group } from './types';
import { getGroupWarnings, getWarningMessages } from './validation';

const en = readLocale('en');
const fr = readLocale('fr');

function group(overrides: Partial<Group> = {}): Group {
  return createGroup({ name: 'Social', sites: 'reddit.com', budgetMinutes: 15, periodSeconds: 86400, ...overrides });
}

describe('getGroupWarnings', () => {
  it('returns nothing for a sensible group', () => {
    expect(getGroupWarnings(group())).toEqual([]);
  });

  it('noSites: empty list, comments only, exceptions only', () => {
    for (const sites of ['', '  \n\n', '# comment', '+reddit.com/r/programming']) {
      expect(getGroupWarnings(group({ sites }))).toEqual([{ type: 'noSites' }]);
    }
  });

  it('invalidLines: with 1-based line numbers', () => {
    expect(getGroupWarnings(group({ sites: 'reddit.com\n~keyword\n\nreddit .com' }))).toEqual([
      { type: 'invalidLines', lines: [2, 4] },
    ]);
  });

  it('noSites and invalidLines together when no line is valid', () => {
    expect(getGroupWarnings(group({ sites: 'FILE' }))).toEqual([
      { type: 'noSites' },
      { type: 'invalidLines', lines: [1] },
    ]);
  });

  it('zeroBudget', () => {
    expect(getGroupWarnings(group({ budgetMinutes: 0 }))).toEqual([{ type: 'zeroBudget' }]);
  });

  it('budgetCoversPeriod: from exactly the period length', () => {
    expect(getGroupWarnings(group({ budgetMinutes: 59, periodSeconds: 3600 }))).toEqual([]);
    expect(getGroupWarnings(group({ budgetMinutes: 60, periodSeconds: 3600 }))).toEqual([
      { type: 'budgetCoversPeriod' },
    ]);
    expect(getGroupWarnings(group({ budgetMinutes: 1440, periodSeconds: 86400 }))).toEqual([
      { type: 'budgetCoversPeriod' },
    ]);
    expect(getGroupWarnings(group({ budgetMinutes: 1440, periodSeconds: 604800 }))).toEqual([]);
  });

  it('noActiveDay', () => {
    const none = [false, false, false, false, false, false, false] as Group['activeDays'];
    expect(getGroupWarnings(group({ activeDays: none }))).toEqual([{ type: 'noActiveDay' }]);
    const one = [false, false, false, true, false, false, false] as Group['activeDays'];
    expect(getGroupWarnings(group({ activeDays: one }))).toEqual([]);
  });

  it('noName: empty or blank name', () => {
    expect(getGroupWarnings(group({ name: '' }))).toEqual([{ type: 'noName' }]);
    expect(getGroupWarnings(group({ name: '   ' }))).toEqual([{ type: 'noName' }]);
  });

  it('lists every warning in a stable order', () => {
    const warnings = getGroupWarnings(
      group({
        name: '',
        sites: 'bad line',
        budgetMinutes: 0,
        activeDays: [false, false, false, false, false, false, false],
      }),
    );
    expect(warnings.map((w) => w.type)).toEqual(['noSites', 'invalidLines', 'zeroBudget', 'noActiveDay', 'noName']);
  });
});

describe('getWarningMessages', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function useMessages(messages: Record<string, string>): void {
    vi.spyOn(browser.i18n, 'getMessage').mockImplementation(((key: string, subs?: string | string[]) => {
      const list = subs === undefined ? [] : Array.isArray(subs) ? subs : [subs];
      return (messages[key] ?? '').replace(/\$(\d)/g, (_, n: string) => list[Number(n) - 1] ?? '');
    }) as never);
  }

  it('translates each warning, with singular and plural ignored lines', () => {
    useMessages(en);
    expect(
      getWarningMessages([
        { type: 'noSites' },
        { type: 'invalidLines', lines: [3] },
        { type: 'invalidLines', lines: [1, 2] },
        { type: 'zeroBudget' },
        { type: 'budgetCoversPeriod' },
        { type: 'noActiveDay' },
        { type: 'noName' },
      ]),
    ).toEqual([
      'This group has no sites',
      '1 line is ignored',
      '2 lines are ignored',
      'Budget is 0: these sites are always blocked',
      'Budget is as long as the period: this group never blocks',
      'No active day: this group never blocks',
      'This group has no name',
    ]);
  });

  it('works in French', () => {
    useMessages(fr);
    expect(getWarningMessages([{ type: 'invalidLines', lines: [1, 2, 5] }])).toEqual(['3 lignes sont ignorées']);
  });

  it('falls back to the key without i18n', () => {
    expect(getWarningMessages([{ type: 'noName' }])).toEqual(['validation_noName']);
  });
});

describe('validation locales', () => {
  it('prefix every validation key', () => {
    const keys = Object.keys(en).filter((key) => key.startsWith('validation_'));
    expect(keys.length).toBeGreaterThanOrEqual(7);
  });
});
