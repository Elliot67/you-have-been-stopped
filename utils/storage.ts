import { storage } from 'wxt/utils/storage';
import { DEFAULT_SETTINGS, type Group, type Settings, type UsageMap } from './types';

/**
 * Storage items, all in `storage.local`, versioned from day one.
 * Only the background writes `usage`.
 */
export const groupsItem = storage.defineItem<Group[]>('local:groups', { fallback: [], version: 1 });

export const settingsItem = storage.defineItem<Settings>('local:settings', {
  fallback: DEFAULT_SETTINGS,
  version: 1,
});

export const usageItem = storage.defineItem<UsageMap>('local:usage', { fallback: {}, version: 1 });

/** Set by the background when Firefox host access to all sites is missing. */
export const missingHostAccessItem = storage.defineItem<boolean>('local:missingHostAccess', {
  fallback: false,
  version: 1,
});

/** Settings with defaults filled in, robust to partially stored objects. */
export async function getSettings(): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...(await settingsItem.getValue()) };
}
