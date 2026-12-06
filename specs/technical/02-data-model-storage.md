# 02 - Data model and storage

## Types (`utils/types.ts`)

```ts
type Weekdays = [boolean, boolean, boolean, boolean, boolean, boolean, boolean]; // Sunday first

interface Group {
  id: string; // crypto.randomUUID()
  name: string;
  enabled: boolean;
  sites: string; // raw text, source of truth (like LeechBlock)
  budgetMinutes: number; // >= 0, total minutes (UI edits it as hours + minutes)
  periodSeconds: 1800 | 3600 | 7200 | 10800 | 14400 | 21600 | 28800 | 43200 | 86400 | 604800;
  activeDays: Weekdays;
  blockMode: 'overlay' | 'grayscale' | 'page';
}

interface Settings {
  matchAllSubdomains: boolean; // false
  bypassDurationsSeconds: number[]; // [30, 60, 300]
  showTimer: boolean; // true
  timerCorner: 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left'; // 'top-left'
}

interface GroupUsage {
  periodStart: number; // epoch ms of the period this usage belongs to
  usedSeconds: number; // budget consumption (excluding bypass)
  lastCountedAt: number; // epoch ms, dedup and gap capping
  bypass?: { grantedSeconds: number; remainingSeconds: number; grantedAt: number };
}
```

## Storage items (`utils/storage.ts`)

All in `storage.local`, defined with `storage.defineItem` with `version` and `migrations` from day one.

| Key              | Type                          | Fallback       |
| ---------------- | ----------------------------- | -------------- |
| `local:groups`   | `Group[]`                     | `[]`           |
| `local:settings` | `Settings`                    | defaults above |
| `local:usage`    | `Record<groupId, GroupUsage>` | `{}`           |

- Only the background writes `usage` (at most once per heartbeat, ~every 5 s while counting).
- Group deletion removes its `usage` entry (done by the background when it sees the group disappear).
- Group order = array order = creation order. No reordering.

## Validation (`utils/validation.ts`)

Pure function `getGroupWarnings(group): GroupWarning[]` used by popup and options. Never blocks saving. In the group form each warning is shown under its field: `noName` under the name, `noSites` and `invalidLines` under the sites, `zeroBudget` and `budgetCoversPeriod` under the budget, `noActiveDay` under the active days.

| Warning              | Condition                                         |
| -------------------- | ------------------------------------------------- |
| `noSites`            | No valid pattern line                             |
| `invalidLines`       | Some lines cannot be compiled (with line numbers) |
| `zeroBudget`         | `budgetMinutes === 0`                             |
| `budgetCoversPeriod` | `budgetMinutes * 60 >= periodSeconds`             |
| `noActiveDay`        | All `activeDays` false                            |
| `noName`             | Trimmed name empty                                |

## Import / export format

```json
{ "app": "you-have-been-stopped", "version": 1, "groups": [...], "settings": {...} }
```

Import validates the shape (`periodSeconds` must be exactly one of the values above), regenerates missing ids, runs migrations if `version` is older, then replaces `groups` and `settings`. Usage of groups whose id no longer exists is removed.
