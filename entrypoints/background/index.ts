import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { blockedPageUrl } from '@/utils/blocked-page';
import { isTrackableUrl } from '@/utils/content-logic';
import { onMessage } from '@/utils/messaging';
import { groupsItem, settingsItem } from '@/utils/storage';
import { createEngine } from './engine';
import { checkHostAccess } from './host-access';

export default defineBackground(() => {
  const engine = createEngine();
  // Queued first: every handler below waits for the in-memory state to be rebuilt.
  void engine.init();

  // All listeners are registered synchronously, so events that wake the background are not lost.
  onMessage('getState', ({ data, sender }) => engine.getState(data.url, sender.tab));
  onMessage('heartbeat', ({ data, sender }) => engine.heartbeat(data, sender.tab));
  onMessage('grantBypass', ({ data, sender }) => engine.grantBypass(data, sender.tab));
  onMessage('peekState', ({ data }) => engine.getState(data.url, undefined));
  // `tabs.update` from the background: the blocked page does not need to be a web accessible resource.
  onMessage('showBlockedPage', async ({ data, sender }) => {
    if (sender.tab?.id === undefined || !isTrackableUrl(data.url)) return;
    await browser.tabs.update(sender.tab.id, {
      url: blockedPageUrl(browser.runtime.getURL('/blocked.html'), data.url),
    });
  });
  onMessage('closeTab', async ({ sender }) => {
    if (sender.tab?.id !== undefined) await browser.tabs.remove(sender.tab.id);
  });
  onMessage('openOptions', () => browser.runtime.openOptionsPage());

  browser.tabs.onActivated.addListener(({ tabId, windowId }) => void engine.onTabActivated(tabId, windowId));
  browser.tabs.onUpdated.addListener((tabId, _changeInfo, tab) => void engine.onTabUpdated(tabId, tab));
  browser.tabs.onAttached.addListener((tabId, { newWindowId }) => void engine.onTabAttached(tabId, newWindowId));
  browser.tabs.onRemoved.addListener((tabId) => void engine.onTabRemoved(tabId));
  // No windows API on Firefox Android: the page reports its own focus there.
  browser.windows?.onFocusChanged.addListener((windowId) => void engine.onWindowFocusChanged(windowId));

  groupsItem.watch((_groups, previous) => void engine.onGroupsChanged(previous));
  settingsItem.watch(() => void engine.onSettingsChanged());

  // Firefox host access to all sites can be withheld or revoked by the user.
  void checkHostAccess(false);
  browser.runtime.onInstalled.addListener(({ reason }) => void checkHostAccess(reason === 'install'));
  browser.permissions.onRemoved.addListener(() => void checkHostAccess(false));
  browser.permissions.onAdded.addListener(() => void checkHostAccess(false));
});
