# 03 - In-page UI

Rendered on websites inside shadow roots: must look the same on any site, in both themes (following the system theme, not the site's).

## Blocking screen

- Full-page opaque `--color-bg` background (the page is not visible behind).
- Centered card, max-width 540 px, `--radius-md`, `--shadow-lg`, padding `--space-5`.

```
┌──────────────────────────────────────────┐
│                                          │
│  (SOCIAL)  reddit.com        ┌────────┐  │  chip + host (ink-muted)
│                              │        │  │
│  ▓Time's up.▓                │  Mike  │  │  --text-display on an accent highlight
│                              │  stop  │  │  Mike: 160 px, vertically centered
│  15:00 of 15:00 used         │        │  │  mono for times
│  Resets today at 12:00       └────────┘  │  --color-ink-muted
│                                          │
│  ┌────────────────────────────────────┐  │
│  │ Need a bit more?                   │  │  --color-muted box, no border
│  │ [ +30 s ] [ +1 min ] [ +5 min ]    │  │  disabled (dashed) → primary (yellow)
│  └────────────────────────────────────┘  │
│                                          │
│  Close tab                   Settings ↗  │  ghost buttons (Settings opens a new tab: external-link icon)
│                                          │  hover / focus: the underline turns wavy
└──────────────────────────────────────────┘
```

- Mike `stop` on the right of the status (chips, title, usage, reset time), 160 px wide, vertically centered. Under 560 px: one column, chips, Mike (160 px), title, usage and reset lines. Removed if the image fails to load. See Mike in [02](./02-components.md).
- Title: the text "Time's up." sits on an accent highlight (`--color-accent` background, `--radius-sm`, horizontal padding 8 px).
- 5 s wait: a 6 px bar along the bottom edge of the extra time box (no track, no outline: only the `--color-ink` fill) fills up linearly and smoothly (CSS animation of `transform`, one step per second under reduced motion), then turns yellow; no countdown text. Buttons stay disabled (dashed) until it is full, then become primary buttons. After a click the page unblocks at once.
- The card never shrinks to the screen height: when taller than the screen, the blocking screen scrolls (the page behind never does).
- Under 420 px: card full width with `--space-4` margin, display text 34 / 38 px, bypass buttons stacked full width.
- Several groups: one chip per group.
- Ghost buttons (Close tab, Settings): ink underline 2 px, straight; on hover / focus it turns wavy (`text-decoration-style: wavy`, echo of the wavy separator). No fill.
- "Settings" ends with the external-link icon, plus a hidden "(opens in a new tab)" for screen readers: it opens the settings in a new tab, the blocked page stays.

## Countdown timer

Small and discreet, always on a plain `--color-surface` fill (no colored background in any state), in the chosen corner, 4 px from the edges: rounded rectangle, `--radius-pill` (6 px), `--border`, no shadow, height 26 px, padding `0 8px`, `--font-mono` 12 px 700.

| State                    | Look                                                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normal                   | `12:34`                                                                                                                                                                             |
| Warning                  | 6 px orange dot (1 px ink ring) before the time, `● 0:48`                                                                                                                           |
| Paused                   | `--color-ink-muted` text and dashed outline                                                                                                                                         |
| Bypass                   | Dashed outline, `+0:42`                                                                                                                                                             |
| Expired (grayscale mode) | `--color-ink-muted` text, `0:00`                                                                                                                                                    |
| Collapsed                | 16×16 px circle, border, 6 px dot in the middle: ink, orange in the warning state, `--color-ink-muted` when paused; blinks slowly (2 s) while counting, static under reduced motion |

- Only the time is shown: no tooltip, no group name.
- Entering the warning state: one short press animation (none with reduced motion).
- Open / close: morph. The content (time or dot) fades out (80 ms), then the outline morphs between the pill and the circle (width, height and radius, 260 ms, ease out with a slight overshoot: `cubic-bezier(0.34, 1.4, 0.64, 1)`), then the new content fades in. Same element, so keyboard focus stays on it. Instant under reduced motion.
