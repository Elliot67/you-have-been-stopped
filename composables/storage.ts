import { onScopeDispose, ref, type Ref } from 'vue';
import type { WxtStorageItem } from 'wxt/utils/storage';
import { groupsItem, missingHostAccessItem, settingsItem, usageItem } from '@/utils/storage';
import { DEFAULT_SETTINGS, type Group, type Settings, type UsageMap } from '@/utils/types';

/** Reactive, read-only view of a storage item: read once, then follows `item.watch()`. Write with the item itself. */
function useStorageItem<T>(item: WxtStorageItem<T, any>, initial: T): { value: Ref<T>; ready: Promise<void> } {
  const value = ref(initial) as Ref<T>;
  const ready = item.getValue().then((stored) => {
    value.value = stored;
  });
  const unwatch = item.watch((next) => {
    value.value = next;
  });
  onScopeDispose(unwatch);
  return { value, ready };
}

export function useGroups() {
  return useStorageItem<Group[]>(groupsItem, []);
}

export function useSettings() {
  const { value, ready } = useStorageItem<Settings>(settingsItem, DEFAULT_SETTINGS);
  return { value, ready };
}

export function useUsage() {
  return useStorageItem<UsageMap>(usageItem, {});
}

export function useMissingHostAccess() {
  return useStorageItem<boolean>(missingHostAccessItem, false);
}

/** Current time, refreshed every `intervalMs` (for live remaining times). */
export function useNow(intervalMs = 1000): Ref<number> {
  const now = ref(Date.now());
  const id = setInterval(() => (now.value = Date.now()), intervalMs);
  onScopeDispose(() => clearInterval(id));
  return now;
}
