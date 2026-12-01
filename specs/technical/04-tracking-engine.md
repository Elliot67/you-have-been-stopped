# 04 - Tracking engine

Lives in the background; pure parts in `utils/accounting.ts`.

## Why heartbeats

MV3 backgrounds can be suspended at any time, so LeechBlock's in-memory `setInterval` ticker is not reliable, and `alarms` are limited to 30 s in Chrome (too coarse for a 30 s bypass). Content scripts of tracked pages therefore drive the clock with heartbeats, and the background accounts elapsed time from timestamps.

## Content side

- On a tracked page, send `heartbeat` every `HEARTBEAT_MS = 5000` while the document is visible.
- Also send immediately on: load, `visibilitychange`, `focus`, `blur`, URL change.
- No periodic heartbeat while hidden.
- **Precise expiry**: when `remainingSeconds` (or `bypassRemainingSeconds`) < 5 and counting, schedule one extra heartbeat at the expected expiry time.
- Between heartbeats, the timer interpolates locally when `counting` is true.
- Blocked pages keep their 5 s heartbeat while visible (it never counts) so a period reset unblocks them.

## Background side, on each heartbeat

1. Find matching enabled groups for the URL.
2. Lazy reset: for each, if `usage.periodStart !== getPeriodStart(now)`, start a new usage (`usedSeconds = 0`, drop bypass).
3. Decide if the tab is **counting** (hardcoded rule, LeechBlock `countFocus` on / `allFocused` off / `useDocFocus` on):
   - tab is the active tab of its window (background's own tab state, not the payload)
   - desktop: `windowId === focusedWindowId` and `focusedWindowId !== WINDOW_ID_NONE`
   - Android (`browser.windows` undefined): `hasFocus && visible` from the payload
4. Compute the elapsed time for this tab: the background keeps per tab `{ lastHeartbeatAt, wasCounting }` in memory. `tabDelta = wasCounting ? clamp(now - lastHeartbeatAt, 0, MAX_GAP_MS) : 0`, with `MAX_GAP_MS = 10000` (gap after sleep or suspension is not counted, clock going backward counts 0). Then store `{ lastHeartbeatAt: now, wasCounting: counting }`. Time is therefore credited for the interval _ending_ at this heartbeat, only if the tab was counting at its start.
5. For each matching group, dedup across tabs: `delta = min(tabDelta, now - usage.lastCountedAt)` (two tabs of the same group never count the same interval twice), then:
   - Active day and not expired → `usedSeconds += delta`.
   - Expired with bypass → `bypass.remainingSeconds -= delta` (clear bypass at 0).
   - Expired without bypass → nothing.
   - `stats.totalSeconds += delta` (also on inactive days and during bypass); during bypass also `stats.bypassSeconds += delta`.
   - If `delta > 0`: `usage.lastCountedAt = now`.
6. Persist changed usage/stats.
7. If a group's expired state changed, push `stateChanged` to every other tab matching it.
8. Reply with `PageState`.

Expired = active day && `usedSeconds >= budgetMinutes * 60` && no bypass with `remainingSeconds > 0`.

## Bypass

- `grantBypass { groupIds, seconds }`: for each group that is currently expired, set `bypass = { grantedSeconds: seconds, remainingSeconds: seconds, grantedAt: now }`, `stats.bypassCount++`, set `lastCountedAt = now`, persist, push `stateChanged` to all matching tabs.
- `seconds` must be one of `settings.bypassDurationsSeconds` (otherwise ignored).
- The 5 s wait is enforced in the content UI only (front-end friction by design).

## Settings changes

On `storage.onChanged` for groups or settings: recompile, recompute every open tab's state, push `stateChanged` where it differs. Changing a group's period resets its usage.

## SPA navigation

Content script detects URL changes with the Navigation API (`navigation.addEventListener('navigate')`) when available, else `popstate` + polling `location.href` every 1 s; on change it sends a heartbeat immediately. `tabs.onUpdated` with `url` also updates the background tab state.
