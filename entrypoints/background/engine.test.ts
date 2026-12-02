import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { groupsItem, settingsItem, usageItem } from '@/utils/storage';
import { createGroup, DEFAULT_SETTINGS, type Group, type PageState } from '@/utils/types';
import { createEngine, type Engine } from './engine';

const NOW = new Date(2026, 2, 4, 10).getTime(); // Wednesday, Europe/Paris
const TODAY = new Date(2026, 2, 4).getTime();
const REDDIT = 'https://www.reddit.com/r/all';
const page = { visible: true, hasFocus: true };
const tabA = { id: 10, windowId: 1, active: true };
const tabB = { id: 11, windowId: 2, active: true };

let engine: Engine;
let social: Group;
let sent: { tabId: number; state: PageState }[];

async function heartbeat(tab: typeof tabA, url = REDDIT): Promise<PageState> {
  return engine.heartbeat({ url, ...page }, tab);
}

beforeEach(async () => {
  fakeBrowser.reset();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  sent = [];
  // The messaging library uses the callback form: `chrome.tabs.sendMessage(tabId, message, options, callback)`.
  vi.spyOn(fakeBrowser.tabs, 'sendMessage').mockImplementation(((
    tabId: number,
    message: { data: PageState },
    _options: unknown,
    callback?: () => void,
  ) => {
    sent.push({ tabId, state: message.data });
    callback?.();
  }) as never);
  social = createGroup({ id: 'social', name: 'Social', sites: 'reddit.com', budgetMinutes: 10 });
  await groupsItem.setValue([social]);
  await settingsItem.setValue(DEFAULT_SETTINGS);
  engine = createEngine();
  await engine.init();
  await engine.onWindowFocusChanged(1);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('engine', () => {
  it('removes the usage of deleted groups on wake', async () => {
    const kept = { periodStart: TODAY, usedSeconds: 30, lastCountedAt: TODAY };
    await usageItem.setValue({ social: kept, gone: { periodStart: TODAY, usedSeconds: 10, lastCountedAt: TODAY } });
    await createEngine().init();
    expect(await usageItem.getValue()).toEqual({ social: kept });
  });

  it('counts the active tab of the focused window between heartbeats', async () => {
    const first = await heartbeat(tabA);
    expect(first).toMatchObject({ tracked: true, counting: true, remainingSeconds: 600 });
    vi.setSystemTime(NOW + 5000);
    const second = await heartbeat(tabA);
    expect(second).toMatchObject({ counting: true, usedSeconds: 5, remainingSeconds: 595 });
    expect((await usageItem.getValue()).social).toEqual({
      periodStart: TODAY,
      usedSeconds: 5,
      lastCountedAt: NOW + 5000,
    });
  });

  it('does not count a tab of an unfocused window', async () => {
    await heartbeat(tabB);
    vi.setSystemTime(NOW + 5000);
    const state = await heartbeat(tabB);
    expect(state).toMatchObject({ counting: false, usedSeconds: 0 });
  });

  it('stops counting when another tab is activated', async () => {
    await engine.onTabUpdated(tabA.id, { ...tabA, url: REDDIT } as never);
    await heartbeat(tabA);
    await engine.onTabActivated(99, 1);
    vi.setSystemTime(NOW + 2000);
    // The interval started while counting: credited, then not counting any more.
    expect(await heartbeat({ ...tabA, active: false })).toMatchObject({ counting: false, usedSeconds: 2 });
    vi.setSystemTime(NOW + 7000);
    expect(await heartbeat({ ...tabA, active: false })).toMatchObject({ usedSeconds: 2 });
  });

  it('answers the popup without counting', async () => {
    await usageItem.setValue({ social: { periodStart: TODAY, usedSeconds: 30, lastCountedAt: TODAY } });
    const state = await engine.getState(REDDIT, undefined);
    expect(state).toMatchObject({ tracked: true, counting: false, usedSeconds: 30 });
    expect(await engine.getState('https://example.com/', undefined)).toMatchObject({ tracked: false });
  });

  it('pushes the expiry to the other tabs of the group', async () => {
    await usageItem.setValue({ social: { periodStart: TODAY, usedSeconds: 598, lastCountedAt: TODAY } });
    await heartbeat({ ...tabB, active: true });
    await heartbeat(tabA);
    vi.setSystemTime(NOW + 5000);
    const state = await heartbeat(tabA);
    expect(state).toMatchObject({ expired: true, expiredGroupIds: ['social'] });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ tabId: tabB.id, state: { expired: true } });
  });

  it('grants a bypass to expired groups and pushes it to the other tabs', async () => {
    await usageItem.setValue({ social: { periodStart: TODAY, usedSeconds: 600, lastCountedAt: TODAY } });
    await heartbeat(tabB);
    await heartbeat(tabA);
    const rejected = await engine.grantBypass({ groupIds: ['social'], seconds: 42 }, tabA);
    expect(rejected.expired).toBe(true);
    expect(sent).toHaveLength(0);
    const state = await engine.grantBypass({ groupIds: ['social'], seconds: 30 }, tabA);
    expect(state).toMatchObject({ expired: false, counting: true, bypassRemainingSeconds: 30 });
    expect(sent.map((s) => s.tabId)).toEqual([tabB.id]);
    expect((await usageItem.getValue()).social!.bypass).toEqual({
      grantedSeconds: 30,
      remainingSeconds: 30,
      grantedAt: NOW,
    });
  });

  it('does not credit an interval closed by a page load (getState)', async () => {
    await heartbeat(tabA);
    vi.setSystemTime(NOW + 3000);
    await engine.getState('https://www.example.org/', tabA);
    vi.setSystemTime(NOW + 5000);
    await heartbeat(tabA);
    expect((await usageItem.getValue()).social?.usedSeconds ?? 0).toBe(0);
  });

  it('does not credit an interval after a long gap (sleep)', async () => {
    await heartbeat(tabA);
    vi.setSystemTime(NOW + 3600_000);
    await heartbeat(tabA);
    expect((await usageItem.getValue()).social?.usedSeconds ?? 0).toBe(0);
  });

  it('cleans up a deleted group and pushes the new state', async () => {
    await heartbeat(tabA);
    vi.setSystemTime(NOW + 5000);
    await heartbeat(tabA);
    const previous = await groupsItem.getValue();
    await groupsItem.setValue([]);
    await engine.onGroupsChanged(previous);
    expect(await usageItem.getValue()).toEqual({});
    expect(sent).toEqual([{ tabId: tabA.id, state: expect.objectContaining({ tracked: false }) }]);
  });

  it('blocks immediately when the budget is lowered below the used time', async () => {
    await usageItem.setValue({ social: { periodStart: TODAY, usedSeconds: 300, lastCountedAt: TODAY } });
    await heartbeat(tabA);
    const previous = await groupsItem.getValue();
    await groupsItem.setValue([{ ...social, budgetMinutes: 5 }]);
    await engine.onGroupsChanged(previous);
    expect(sent).toEqual([{ tabId: tabA.id, state: expect.objectContaining({ expired: true }) }]);
    expect((await usageItem.getValue()).social!.usedSeconds).toBe(300);
  });

  it('resets usage when the period changes', async () => {
    await usageItem.setValue({ social: { periodStart: TODAY, usedSeconds: 300, lastCountedAt: TODAY } });
    const previous = await groupsItem.getValue();
    await groupsItem.setValue([{ ...social, periodSeconds: 3600 }]);
    await engine.onGroupsChanged(previous);
    expect((await usageItem.getValue()).social).toEqual({ periodStart: NOW, usedSeconds: 0, lastCountedAt: NOW });
  });

  it('serializes concurrent heartbeats without losing updates', async () => {
    const other = createGroup({ id: 'other', sites: 'example.com', budgetMinutes: 0 });
    const previous = await groupsItem.getValue();
    await groupsItem.setValue([social, other]);
    await engine.onGroupsChanged(previous);
    await heartbeat(tabA);
    vi.setSystemTime(NOW + 5000);
    await Promise.all([heartbeat(tabA), engine.grantBypass({ groupIds: ['other'], seconds: 30 }, tabA)]);
    const usage = await usageItem.getValue();
    expect(usage.social!.usedSeconds).toBe(5);
    expect(usage.other!.bypass).toMatchObject({ grantedSeconds: 30, remainingSeconds: 30 });
  });
});
