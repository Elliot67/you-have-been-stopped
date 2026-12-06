# 01 - Architecture

## Components

```
 ┌──────────────┐  get-state / heartbeat / grant-bypass   ┌───────────────────┐
 │ content      │ ──────────────────────────────────────▶ │ background        │
 │ (every page) │ ◀────────────────────────────────────── │ (SW / event page) │
 │ - URL watch  │      reply / state-changed push         │ - matcher         │
 │ - focus      │                                          │ - tracking engine │
 │ - timer UI   │                                          │ - bypass          │
 │ - blocking   │                                          │ - tab/window state│
 └──────────────┘                                          └─────────┬─────────┘
                                                                     │
 ┌──────────────┐           storage.onChanged              ┌─────────▼─────────┐
 │ popup /      │ ◀──────────────────────────────────────▶ │ storage.local     │
 │ options      │                                          └───────────────────┘
 └──────────────┘
```

- **The background is the single source of truth** for usage, expiry and bypass. Content scripts never decide; they render the `PageState` they receive.
- Extension pages (popup, options) read and write groups and settings directly through `utils/storage.ts`, and react to `storage.onChanged`. They read usage from storage too, and never write it.
- The background reacts to group/settings changes (`storage.onChanged`): recompiles patterns, re-evaluates every open tab, pushes `state-changed` where the state changed.

## Background lifecycle

- Chrome: service worker; Firefox: event page (`background.scripts`). Both can be suspended at any time.
- In-memory state (rebuilt on every wake from storage + `tabs.query`):
  - compiled patterns per group
  - per-tab `{ url, windowId, active }`
  - focused window id
  - usage cache
- Listeners registered synchronously at top level of `defineBackground`: `runtime.onMessage` (via messaging lib), `tabs.onActivated`, `tabs.onUpdated`, `tabs.onRemoved`, `windows.onFocusChanged` (guarded), `storage.onChanged`, `permissions.onRemoved`, `runtime.onInstalled`.
- Heartbeats from tracked pages keep it alive while the user is on a tracked site; it can sleep otherwise.

## Messages (`utils/messaging.ts`)

| Message           | Direction                                          | Payload                      | Reply       |
| ----------------- | -------------------------------------------------- | ---------------------------- | ----------- |
| `getState`        | content or popup → bg (no counting from the popup) | `{ url }`                    | `PageState` |
| `heartbeat`       | content → bg                                       | `{ url, visible, hasFocus }` | `PageState` |
| `grantBypass`     | content → bg                                       | `{ groupIds, seconds }`      | `PageState` |
| `peekState`       | blocked page → bg                                  | `{ url }`                    | `PageState` |
| `showBlockedPage` | content → bg                                       | `{ url }`                    | -           |
| `closeTab`        | content → bg                                       | -                            | -           |
| `openOptions`     | content → bg                                       | -                            | -           |
| `stateChanged`    | bg → content (`sendMessage` with `tabId`)          | `PageState`                  | -           |

```ts
interface PageState {
  tracked: boolean;
  groups: { id: string; name: string }[];
  counting: boolean;
  remainingSeconds: number; // smallest across matching groups, bypass excluded
  usedSeconds: number; // of the most constrained group
  budgetSeconds: number;
  resetsAt: number; // epoch ms
  expired: boolean;
  blockMode: 'overlay' | 'grayscale' | 'page'; // across expired groups: 'page' wins, then 'overlay'
  expiredGroupIds: string[];
  bypassRemainingSeconds?: number;
  // display settings needed in the page
  bypassDurationsSeconds: number[];
  showTimer: boolean;
  timerCorner: 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left';
}
```

The sender tab id comes from the message sender, never from the payload.
