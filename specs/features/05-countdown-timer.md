# 05 - Countdown timer

## Goal

Show the remaining time on tracked pages, so the block never comes as a surprise. It is also the only warning before expiry.

## Behaviour

- Shown on tracked pages only, when enabled (global setting, on by default).
- Placed in a corner of the page, **top-left** by default (configurable: any corner).
- Shows the remaining time (`12:34`, or `1:02:03` above one hour).
- If the page belongs to several groups: the smallest remaining time.
- Updates every second while time is counting.
- Hidden while the blocking screen is shown, and while a video is fullscreen.

## States

| State   | Meaning                                                            |
| ------- | ------------------------------------------------------------------ |
| Normal  | Time is counting                                                   |
| Warning | Less than 1 minute left (fixed, not configurable): stands out more |
| Paused  | Not counting (tab or window not focused)                           |
| Bypass  | Extra time is running: shows `+0:42`                               |
| Expired | Black and white mode after expiry: shows `0:00`                    |

## Interaction

- Only the time is shown: no group name, no tooltip.
- Click / tap: morphs into a small circle; click / tap again to restore. Applies to the current tab only, until reload.
- Shrunk: a dot in the middle of the circle blinks slowly while time is counting, so the user knows it still runs; it turns orange in the warning state. Expanded, the warning state shows the same orange dot before the time (the timer never gets a colored background).
