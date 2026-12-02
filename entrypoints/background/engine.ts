import { browser, type Browser } from 'wxt/browser';
import {
  applyBypassGrant,
  applyHeartbeat,
  buildPageState,
  getTabDeltaMs,
  isTabCounting,
  reconcileGroups,
  WINDOW_ID_NONE,
  type Accounts,
  type AccountsUpdate,
  type TabClock,
} from '@/utils/accounting';
import { sendMessage, type HeartbeatPayload } from '@/utils/messaging';
import { compileSites, matchesGroup, type CompiledGroup } from '@/utils/patterns';
import { storage } from 'wxt/utils/storage';
import { getGroupStatus } from '@/utils/status';
import { getSettings, groupsItem, settingsItem, usageItem } from '@/utils/storage';
import { DEFAULT_SETTINGS, type Group, type PageState, type Settings, type UsageMap } from '@/utils/types';

/** What the background knows about an open tab. */
interface TabRecord {
  url?: string;
  windowId?: number;
  active: boolean;
  /** Last values reported by the page, only used without windows API (Firefox Android). */
  visible: boolean;
  hasFocus: boolean;
}

/** The part of `runtime.MessageSender['tab']` the engine needs. */
export interface SenderTab {
  id?: number;
  windowId?: number;
  active?: boolean;
  url?: string;
}

/**
 * Tracking engine: in-memory state rebuilt on every wake, thin layer over `utils/accounting.ts`.
 * Every operation runs in one promise queue, so storage read-modify-write cycles never interleave.
 */
export function createEngine() {
  let groups: Group[] = [];
  let settings: Settings = DEFAULT_SETTINGS;
  const compiled = new Map<string, CompiledGroup>();
  const tabs = new Map<number, TabRecord>();
  const clocks = new Map<number, TabClock>();
  /** Last state sent to each tab (JSON), to push only where it differs. */
  const lastStates = new Map<number, string>();
  /** `null` when the windows API is unavailable (Firefox Android). */
  let focusedWindowId: number | null = browser.windows ? WINDOW_ID_NONE : null;

  let queue: Promise<unknown> = Promise.resolve();
  function serialize<T>(task: () => Promise<T> | T): Promise<T> {
    const run = queue.then(task);
    queue = run.catch((error: unknown) => console.error('[background]', error));
    return run;
  }

  // ---- Config and storage ----

  function applyConfig(nextGroups: Group[], nextSettings: Settings): void {
    groups = nextGroups;
    settings = nextSettings;
    compiled.clear();
    for (const group of groups) compiled.set(group.id, compileSites(group.sites, settings.matchAllSubdomains));
  }

  async function loadConfig(): Promise<void> {
    applyConfig(await groupsItem.getValue(), await getSettings());
  }

  function matchingGroups(url: string | undefined): Group[] {
    if (!url) return [];
    return groups.filter((g) => {
      const c = compiled.get(g.id);
      return g.enabled && c !== undefined && matchesGroup(url, c);
    });
  }

  async function readAccounts(): Promise<Accounts> {
    return { usage: await usageItem.getValue() };
  }

  /**
   * Reloads the config and reads the accounts in a single `storage.local.get`, so orphan cleanup never runs with
   * groups older than the accounts (e.g. groups and usage written together right when the background wakes).
   */
  async function reloadForReconcile(): Promise<Accounts> {
    const [g, st, u] = await storage.getItems([groupsItem, settingsItem, usageItem]);
    applyConfig((g?.value as Group[] | null) ?? [], { ...DEFAULT_SETTINGS, ...(st?.value as Settings | null) });
    return { usage: (u?.value as UsageMap | null) ?? {} };
  }

  async function persist(update: AccountsUpdate): Promise<void> {
    if (update.usageChanged) await usageItem.setValue(update.usage);
  }

  // ---- Tabs ----

  function tabCounting(record: TabRecord | undefined): boolean {
    if (!record) return false;
    return isTabCounting({
      tabActive: record.active,
      tabWindowId: record.windowId,
      focusedWindowId,
      visible: record.visible,
      hasFocus: record.hasFocus,
    });
  }

  function updateTab(tab: SenderTab, url: string, page?: { visible: boolean; hasFocus: boolean }): TabRecord {
    const previous = tabs.get(tab.id!);
    const record: TabRecord = {
      url,
      windowId: tab.windowId ?? previous?.windowId,
      active: tab.active ?? previous?.active ?? false,
      visible: page?.visible ?? previous?.visible ?? false,
      hasFocus: page?.hasFocus ?? previous?.hasFocus ?? false,
    };
    tabs.set(tab.id!, record);
    return record;
  }

  function stateForTab(tabId: number, usage: Accounts['usage'], nowMs: number): PageState {
    const record = tabs.get(tabId);
    return buildPageState(matchingGroups(record?.url), usage, settings, tabCounting(record), nowMs);
  }

  function remember(tabId: number, state: PageState): PageState {
    lastStates.set(tabId, JSON.stringify(state));
    return state;
  }

  /** Sends the current state to tabs. Not awaited, so a page that never answers cannot stall the queue. */
  function push(tabIds: number[], usage: Accounts['usage'], onlyIfChanged: boolean): void {
    const nowMs = Date.now();
    for (const tabId of tabIds) {
      const record = tabs.get(tabId);
      if (!record?.url || !/^https?:/i.test(record.url)) continue;
      const state = stateForTab(tabId, usage, nowMs);
      const json = JSON.stringify(state);
      if (onlyIfChanged && lastStates.get(tabId) === json) continue;
      lastStates.set(tabId, json);
      // Fails for tabs without content script (not loaded yet, restricted page): nothing to update there.
      sendMessage('stateChanged', state, tabId).catch(() => undefined);
    }
  }

  /** Tabs (other than `exceptTabId`) whose URL matches one of `groupIds`. */
  function tabsMatching(groupIds: readonly string[], exceptTabId?: number): number[] {
    const ids = new Set(groupIds);
    return [...tabs.entries()]
      .filter(([tabId, record]) => tabId !== exceptTabId && matchingGroups(record.url).some((g) => ids.has(g.id)))
      .map(([tabId]) => tabId);
  }

  /** Recomputes every open tab's state and pushes it where it differs from what the tab last received. */
  function reevaluateAllTabs(usage: Accounts['usage']): void {
    push([...tabs.keys()], usage, true);
  }

  // ---- Lifecycle ----

  async function init(): Promise<void> {
    await loadConfig();
    const [allTabs, focused] = await Promise.all([
      browser.tabs.query({}),
      browser.windows ? browser.windows.getLastFocused().catch(() => undefined) : undefined,
    ]);
    for (const tab of allTabs) {
      if (tab.id === undefined) continue;
      tabs.set(tab.id, { url: tab.url, windowId: tab.windowId, active: tab.active, visible: false, hasFocus: false });
    }
    if (browser.windows) focusedWindowId = focused?.focused && focused.id !== undefined ? focused.id : WINDOW_ID_NONE;
    const accounts = await reloadForReconcile(); // before reading `groups`, which it refreshes
    await persist(reconcileGroups(undefined, groups, accounts, Date.now()));
  }

  // ---- Messages ----

  async function getState(url: string, tab: SenderTab | undefined): Promise<PageState> {
    const nowMs = Date.now();
    const { usage } = await readAccounts();
    // From the popup (no sender tab): state for the URL, no counting, no bookkeeping.
    if (tab?.id === undefined) return buildPageState(matchingGroups(url), usage, settings, false, nowMs);
    updateTab(tab, url);
    // A page load (`getState`) closes the tab's interval: time before it is never credited to the previous page.
    clocks.delete(tab.id);
    return remember(tab.id, stateForTab(tab.id, usage, nowMs));
  }

  async function heartbeat(payload: HeartbeatPayload, tab: SenderTab | undefined): Promise<PageState> {
    const nowMs = Date.now();
    const matching = matchingGroups(payload.url);
    if (tab?.id === undefined) {
      return buildPageState(matching, (await readAccounts()).usage, settings, false, nowMs);
    }
    const tabId = tab.id;
    const record = updateTab(tab, payload.url, payload);
    const counting = tabCounting(record);
    // Credit the interval ending now to the groups the tab was counting for at its start.
    const clock = clocks.get(tabId);
    const tabDeltaMs = getTabDeltaMs(clock, nowMs);
    const creditedIds = tabDeltaMs > 0 ? (clock?.countingGroupIds ?? []) : [];
    const startClock = (usage: Accounts['usage']) => {
      // The next interval only counts if it starts counting: tab in front and page not blocked right now.
      const blocked = matching.some((g) => getGroupStatus(g, usage[g.id], nowMs).expired);
      clocks.set(tabId, {
        lastHeartbeatAt: nowMs,
        countingGroupIds: counting && !blocked ? matching.map((g) => g.id) : [],
      });
    };

    const involved = groups.filter((g) => g.enabled && (matching.includes(g) || creditedIds.includes(g.id)));
    if (involved.length === 0) {
      startClock({});
      return remember(tabId, stateForTab(tabId, {}, nowMs));
    }
    const update = applyHeartbeat(involved, creditedIds, await readAccounts(), tabDeltaMs, nowMs);
    await persist(update);
    startClock(update.usage);
    if (update.pushGroupIds.length > 0) push(tabsMatching(update.pushGroupIds, tabId), update.usage, false);
    return remember(tabId, stateForTab(tabId, update.usage, nowMs));
  }

  async function grantBypass(
    data: { groupIds: string[]; seconds: number },
    tab: SenderTab | undefined,
  ): Promise<PageState> {
    const nowMs = Date.now();
    const candidates = groups.filter((g) => g.enabled && data.groupIds.includes(g.id));
    const update = applyBypassGrant(
      candidates,
      await readAccounts(),
      data.seconds,
      settings.bypassDurationsSeconds,
      nowMs,
    );
    await persist(update);
    if (update.grantedGroupIds.length > 0) {
      push(tabsMatching(update.grantedGroupIds, tab?.id), update.usage, false);
    }
    if (tab?.id === undefined) return buildPageState([], update.usage, settings, false, nowMs);
    // Last URL reported by the page (SPA navigation included), else the browser's.
    const url = tabs.get(tab.id)?.url ?? tab.url;
    if (url) updateTab(tab, url);
    return remember(tab.id, stateForTab(tab.id, update.usage, nowMs));
  }

  // ---- Browser events ----

  function onTabActivated(tabId: number, windowId: number): void {
    for (const record of tabs.values()) if (record.windowId === windowId) record.active = false;
    const record = tabs.get(tabId);
    if (record) record.active = true;
    else tabs.set(tabId, { windowId, active: true, visible: false, hasFocus: false });
  }

  function onTabUpdated(tabId: number, tab: Browser.tabs.Tab): void {
    const record = tabs.get(tabId);
    tabs.set(tabId, {
      url: tab.url ?? record?.url,
      windowId: tab.windowId,
      active: tab.active,
      visible: record?.visible ?? false,
      hasFocus: record?.hasFocus ?? false,
    });
  }

  function onTabAttached(tabId: number, windowId: number): void {
    const record = tabs.get(tabId);
    if (record) record.windowId = windowId;
  }

  function onTabRemoved(tabId: number): void {
    tabs.delete(tabId);
    clocks.delete(tabId);
    lastStates.delete(tabId);
  }

  function onWindowFocusChanged(windowId: number): void {
    focusedWindowId = windowId;
  }

  async function onGroupsChanged(previous: Group[] | undefined): Promise<void> {
    const accounts = await reloadForReconcile(); // before reading `groups`, which it refreshes
    const update = reconcileGroups(previous, groups, accounts, Date.now());
    await persist(update);
    reevaluateAllTabs(update.usage);
  }

  async function onSettingsChanged(): Promise<void> {
    await loadConfig();
    reevaluateAllTabs((await readAccounts()).usage);
  }

  return {
    /** Must be the first call, queued before any other operation. */
    init: () => serialize(init),
    getState: (url: string, tab: SenderTab | undefined) => serialize(() => getState(url, tab)),
    heartbeat: (payload: HeartbeatPayload, tab: SenderTab | undefined) => serialize(() => heartbeat(payload, tab)),
    grantBypass: (data: { groupIds: string[]; seconds: number }, tab: SenderTab | undefined) =>
      serialize(() => grantBypass(data, tab)),
    onTabActivated: (tabId: number, windowId: number) => serialize(() => onTabActivated(tabId, windowId)),
    onTabUpdated: (tabId: number, tab: Browser.tabs.Tab) => serialize(() => onTabUpdated(tabId, tab)),
    onTabAttached: (tabId: number, windowId: number) => serialize(() => onTabAttached(tabId, windowId)),
    onTabRemoved: (tabId: number) => serialize(() => onTabRemoved(tabId)),
    onWindowFocusChanged: (windowId: number) => serialize(() => onWindowFocusChanged(windowId)),
    onGroupsChanged: (previous: Group[] | undefined) => serialize(() => onGroupsChanged(previous)),
    onSettingsChanged: () => serialize(onSettingsChanged),
  };
}

export type Engine = ReturnType<typeof createEngine>;
