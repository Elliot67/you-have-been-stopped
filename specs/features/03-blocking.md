# 03 - Blocking

## Goal

When a group is expired, block its sites **in place**: no reload, no redirect, the page state is kept.

Two modes, chosen per group:

| Mode                      | Effect                         | Page usable? | Bypass                        |
| ------------------------- | ------------------------------ | ------------ | ----------------------------- |
| Blocking screen (default) | A screen covers the whole page | No           | Yes, see [04](./04-bypass.md) |
| Black and white           | The page turns black and white | Yes          | No                            |

## When

- As soon as the group expires, **all open tabs** of the group are blocked at once, not only the visible one.
- Opening a site of an already expired group shows it blocked right away, without its content flashing first.
- If a page belongs to several expired groups with different modes, the blocking screen wins.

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

## Unblocking

The block disappears without reload when:

- A bypass is granted (blocking screen only), or
- The period resets, or
- The settings change so the page is no longer expired (group disabled, budget raised, site removed, mode changed).

## Known limitation

Some pages cannot be blocked because browsers forbid extensions from acting on them: browser internal pages, extension stores (Chrome Web Store, addons.mozilla.org), the built-in PDF viewer. Time is not tracked there either. Accepted, no workaround. (LeechBlock blocks by redirecting from the background, which is why it is less affected.)
