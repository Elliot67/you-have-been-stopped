import { t, uiLanguage } from './i18n';
import type { Group } from './types';

/** Group name for display: "Untitled group" when empty. */
export function displayGroupName(group: Pick<Group, 'name'>): string {
  return group.name.trim() || t('untitledGroup');
}

/** "Resets today at 12:00", "Resets tomorrow at 00:00", "Resets on Sunday at 00:00". */
export function formatResetsAt(resetsAt: number, nowMs: number = Date.now()): string {
  const lang = uiLanguage();
  const time = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' }).format(resetsAt);
  const dayIndex = (ms: number) => {
    const d = new Date(ms);
    return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
  };
  const days = dayIndex(resetsAt) - dayIndex(nowMs);
  if (days <= 0) return t('resetsTodayAt', time);
  if (days === 1) return t('resetsTomorrowAt', time);
  const weekday = new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(resetsAt);
  return t('resetsOnAt', [weekday, time]);
}
