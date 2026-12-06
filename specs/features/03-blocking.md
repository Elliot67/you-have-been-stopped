# 03 - Blocking

## Goal

When a group is expired, block its sites **in place**: no reload, no redirect, the page state is kept. The separate page mode is the exception: it is a fallback for sites that do not work well with the blocking screen.

Three modes, chosen per group:

| Mode                      | Effect                         | Page usable? | Bypass                        |
| ------------------------- | ------------------------------ | ------------ | ----------------------------- |
| Blocking screen (default) | A screen covers the whole page | No           | Yes, see [04](./04-bypass.md) |
| Black and white           | The page turns black and white | Yes          | No                            |
| Separate page             | The tab goes to a simple page  | No           | Yes, see [04](./04-bypass.md) |

## When

- As soon as the group expires, **all open tabs** of the group are blocked at once, not only the visible one.
- Opening a site of an already expired group shows it blocked right away, without its content flashing first.
- If a page belongs to several expired groups with different modes, the separate page wins, then the blocking screen.

## Blocking screen

- Covers the whole page; nothing underneath can be clicked, scrolled or typed into, and site keyboard shortcuts do not work.
- Pauses any playing video or audio and keeps it paused. Media does not resume by itself afterwards.
- Leaves fullscreen if a video was fullscreen.
- Shows:
  - Mike, the mascot, holding up his hands to stop you
  - "Time's up"
  - Group name and site
  - Time used vs budget ("15 min of 15 min used")
  - When the budget comes back ("Resets at 12:00", "Resets tomorrow at 00:00")
  - The bypass section (see [04](./04-bypass.md))
  - "Close tab" and "Settings" actions
- Usable with keyboard and screen readers, on desktop and on phones. When it is taller than the screen, the blocking screen itself scrolls (the page behind never does).

## Black and white mode

- The whole page turns black and white; it stays fully usable.
- The countdown timer, if shown, displays `0:00` in its expired state.

## Separate page

- The tab leaves the site and shows a simple extension page. The site state is lost (scroll, video position, typed text).
- Shows Mike, "Time's up", group name and site, time used vs budget, when the budget comes back, the bypass buttons (same 5 s wait) and "Close tab" and "Settings".
- The tab goes back to the blocked address on its own when it is no longer blocked (bypass, period reset, settings change).
- Known limitation: the browser "Back" button from the separate page goes back to the blocked site, which sends the tab to the separate page again.

## Unblocking

The block disappears without reload (separate page: the tab goes back to the site) when:

- A bypass is granted (blocking screen and separate page), or
- The period resets, or
- The settings change so the page is no longer expired (group disabled, budget raised, site removed, mode changed).

## Known limitation

Some pages cannot be blocked because browsers forbid extensions from acting on them: browser internal pages, extension stores (Chrome Web Store, addons.mozilla.org), the built-in PDF viewer. Time is not tracked there either. Accepted, no workaround. (LeechBlock blocks by redirecting from the background, which is why it is less affected.)
