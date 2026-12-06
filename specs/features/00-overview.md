# 00 - Overview

## Vision

"You Have Been Stopped" is a browser extension that gives each **group of websites** a limited amount of time per period (e.g. 15 min per day for "Social": reddit.com, x.com...). When the time is spent, the website is blocked **in place**: the user stays on the same page, nothing is reloaded or redirected, and the page is either covered by a blocking screen or turned black and white. For the few sites that break the blocking screen, a group can instead send the tab to a separate page.

The blocking screen is a speed bump, not a wall: after a short forced wait, the user can knowingly give themselves a little more time (+30 s, +1 min, +5 min), after which the block comes back.

It is meant to be a **much simpler alternative** to LeechBlock NG: few options, sensible behaviour, no configuration rabbit hole.

## Principles

1. **Block in place.** The user never leaves the page. Its state (scroll, video position, typed text) is kept. The separate page mode is the only exception, offered as a fallback.
2. **Groups, not sites.** Every limit belongs to a group. A site is only tracked if it belongs to a group.
3. **Conscious friction over hard locks.** The goal is to make the user notice and decide, not to forbid. Settings are always editable, at any time, even while blocked.
4. **Simple.** When in doubt, drop the option.
5. **Private.** No account, no sync, no tracking, no data ever leaves the device.
6. **Everywhere.** Works the same on Chrome, Firefox and Firefox for Android, with a responsive interface.

## Features

| #   | Feature                                                                                 |
| --- | --------------------------------------------------------------------------------------- |
| 01  | [Site groups](./01-site-groups.md): groups, site list, time budget, period, active days |
| 02  | [Time tracking](./02-time-tracking.md): what counts as time spent, reset                |
| 03  | [Blocking](./03-blocking.md): blocking screen, black and white mode or separate page    |
| 04  | [Bypass](./04-bypass.md): extra time from the blocking screen                           |
| 05  | [Countdown timer](./05-countdown-timer.md): remaining time shown on the page            |
| 06  | [Popup](./06-popup.md): quick status from the toolbar                                   |
| 07  | [Settings](./07-settings.md): managing groups and global settings                       |
| 09  | [Supported platforms](./09-platforms.md)                                                |

## Out of scope

- Redirecting to a page chosen by the user, closing or network-blocking websites
- Scheduled blocking ("block 9:00-17:00 whatever the time spent")
- Password, lock or delay protecting the settings
- Sync between devices
- Time shown in the toolbar icon badge
- Statistics or history of time spent (removed: not useful)
- Blocking by keyword or by referrer
- Inactivity detection
- Safari and Chromium-based mobile browsers

## Glossary

| Term         | Meaning                                                                |
| ------------ | ---------------------------------------------------------------------- |
| Group        | Named list of sites sharing one time budget                            |
| Budget       | Time allowed per period for a group                                    |
| Usage        | Time consumed by a group in the current period                         |
| Period       | Time window after which usage goes back to zero (e.g. 12 hours, 1 day) |
| Expired      | Usage has reached the budget and no bypass is running                  |
| Bypass       | Extra time granted by the user from the blocking screen                |
| Tracked page | Page whose address belongs to at least one enabled group               |
| Mike         | The mascot, a police officer who stops you (logo and illustrations)    |
