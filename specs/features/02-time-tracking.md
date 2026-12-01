# 02 - Time tracking

## Goal

Measure how much time the user actually spends on each group's sites during the current period. A few seconds of imprecision is acceptable.

## What counts

Time counts toward a group only while **all** of these are true:

1. The page belongs to the group, the group is enabled and today is an active day.
2. The page is in the **active tab**.
3. The browser window is the **focused window** (on Firefox for Android: the browser is in the foreground and the page has focus).
4. The group is not expired, or a bypass is running.

This rule is fixed and not configurable. Consequences:

- Background tabs never count.
- Another app or window in front stops the count.
- There is no inactivity detection: reading or watching a video without touching anything counts.
- Several tabs or windows on the same group never count double.
- Time spent on a blocked page does not count (also in black and white mode, where the page stays usable).

## Reset

- At the end of each period (see [01](./01-site-groups.md)), usage goes back to zero and blocked pages are unblocked, without reloading them.
- A computer put to sleep or a closed browser does not count as time spent.

## Edge cases

- Single-page sites (reddit, youtube...): navigating inside the site without reload is detected, so moving from a tracked path (`youtube.com/shorts`) to an untracked one stops the count, and vice versa.
- Private windows: tracked like normal windows, if the user allowed the extension there.
- Embedded frames: only the main page is considered.
