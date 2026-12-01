# 03 - In-page UI

Rendered on websites inside shadow roots: must look the same on any site, in both themes (following the system theme, not the site's).

## Blocking screen

- Full-page opaque `--color-bg` background (the page is not visible behind).
- Centered card, max-width 440 px, `--radius-md`, `--shadow-lg`, padding `--space-5`.

```
┌──────────────────────────────────────────┐
│                                          │
│  (SOCIAL)  reddit.com                    │  chip + host (ink-muted)
│                                          │
│  ▓Time's up.▓                            │  --text-display on an accent highlight
│                                          │
│  15:00 of 15:00 used                     │  mono for times
│  Resets today at 12:00                   │  --color-ink-muted
│                                          │
│  ┌────────────────────────────────────┐  │
│  │ Need a bit more? Available in 4s   │  │  --color-muted box, no border
│  │ [ +30 s ] [ +1 min ] [ +5 min ]    │  │  disabled (dashed) → primary (yellow)
│  └────────────────────────────────────┘  │
│                                          │
│  Close tab                     Settings  │  ghost buttons
└──────────────────────────────────────────┘
```

- Title: the text "Time's up." sits on an accent highlight (`--color-accent` background, `--radius-sm`, horizontal padding 8 px).
- During the 5 s wait, buttons are disabled; then they become primary buttons. After a click, the box text confirms ("+30 s granted").
- Under 420 px: card full width with `--space-4` margin, display text 34 / 38 px, bypass buttons stacked full width.
- Several groups: one chip per group.

## Countdown timer

Pill in the chosen corner: `--radius-pill`, `--border`, `--shadow-sm`, height 32 px, padding `0 12px`, `--font-mono` 14 px 700.

| State                    | Look                                                                         |
| ------------------------ | ---------------------------------------------------------------------------- |
| Normal                   | `--color-surface` fill, `12:34`                                              |
| Warning                  | `--color-accent` fill, `--color-on-accent` text, `0:48`                      |
| Paused                   | `--color-muted` fill, `--color-ink-muted` text and dashed outline, no shadow |
| Bypass                   | `--color-surface` fill, dashed outline, `+0:42`                              |
| Expired (grayscale mode) | `--color-invert-bg` fill, `--color-invert-ink` text, `0:00`                  |
| Collapsed                | 16×16 px circle, `--color-surface`, border and shadow                        |

- Tooltip (hover or long press): small card with group name, "used / budget".
- Entering the warning state: one short press animation (none with reduced motion).
