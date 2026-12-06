# 04 - Bypass

## Goal

From the blocking screen, let the user knowingly give themselves a little more time, after a forced wait. Equivalent of LeechBlock's temporary override, without leaving the page and without password.

## Behaviour

1. Every time the blocking screen appears, the bypass buttons are **disabled for 5 seconds**, with a progress bar filling up (no countdown text). The wait is always the same. It only runs while the page is visible.
2. Then one button per duration is enabled: by default **+30 s**, **+1 min**, **+5 min** (configurable, see [07](./07-settings.md)): from 0 to 5 durations. With 0, the blocking screen offers no extra time at all.
3. Clicking a button unblocks the page and **every other open tab** of the same group(s). If the page belongs to several expired groups, all of them get the extra time.
4. Extra time is consumed with the same rule as normal time ([02](./02-time-tracking.md)): leaving the site does not burn it.
5. While a bypass runs, the timer shows the remaining extra time in a distinct style ([05](./05-countdown-timer.md)).
6. When the extra time is used up, the block comes back on all tabs of the group, with a new 5 s wait.
7. Unused extra time is lost when the period resets.

## Rules

- Only available from the blocking screen or the separate page, once expired. Never before expiry, never in black and white mode.
- Unlimited number of bypasses.
- The number of bypasses is not recorded nor shown.
