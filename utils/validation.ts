import { t } from './i18n';
import { compileSites } from './patterns';
import type { Group } from './types';

/** Questionable configuration of a group. It never prevents saving, it is only shown as a warning. */
export type GroupWarning =
  | { type: 'noSites' }
  | { type: 'invalidLines'; lines: number[] } // 1-based line numbers of `group.sites`
  | { type: 'zeroBudget' }
  | { type: 'budgetCoversPeriod' }
  | { type: 'noActiveDay' }
  | { type: 'noName' };

export type GroupWarningType = GroupWarning['type'];

/** Warnings of a group, in a stable order (see specs/technical/02-data-model-storage.md "Validation"). */
export function getGroupWarnings(
  group: Pick<Group, 'name' | 'sites' | 'budgetMinutes' | 'periodSeconds' | 'activeDays'>,
  matchAllSubdomains = false,
): GroupWarning[] {
  const warnings: GroupWarning[] = [];
  const compiled = compileSites(group.sites, matchAllSubdomains);
  // Exceptions alone block nothing, so they do not count as sites.
  if (!compiled.block) warnings.push({ type: 'noSites' });
  if (compiled.invalidLines.length > 0) warnings.push({ type: 'invalidLines', lines: compiled.invalidLines });
  if (group.budgetMinutes === 0) warnings.push({ type: 'zeroBudget' });
  if (group.budgetMinutes * 60 >= group.periodSeconds) warnings.push({ type: 'budgetCoversPeriod' });
  if (!group.activeDays.some(Boolean)) warnings.push({ type: 'noActiveDay' });
  if (group.name.trim() === '') warnings.push({ type: 'noName' });
  return warnings;
}

/** Translated message of one warning. */
export function getWarningMessage(warning: GroupWarning): string {
  switch (warning.type) {
    case 'noSites':
      return t('validation_noSites');
    case 'invalidLines':
      return warning.lines.length === 1
        ? t('validation_invalidLine')
        : t('validation_invalidLines', warning.lines.length);
    case 'zeroBudget':
      return t('validation_zeroBudget');
    case 'budgetCoversPeriod':
      return t('validation_budgetCoversPeriod');
    case 'noActiveDay':
      return t('validation_noActiveDay');
    case 'noName':
      return t('validation_noName');
  }
}

/** Translated messages of a list of warnings, in the same order. */
export function getWarningMessages(warnings: GroupWarning[]): string[] {
  return warnings.map(getWarningMessage);
}
