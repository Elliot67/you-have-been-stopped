# 01 - Design tokens

Defined once as CSS custom properties in `assets/styles/tokens.css`, imported by every extension page and injected in the content script shadow roots. Light values on `:root`, dark values under `@media (prefers-color-scheme: dark)`. Components only use tokens, never raw values.

## Colors

The whole palette. Nothing else is allowed.

| Token                | Light     | Dark      | Use                                                 |
| -------------------- | --------- | --------- | --------------------------------------------------- |
| `--color-bg`         | `#FFFFFF` | `#121212` | Page background                                     |
| `--color-surface`    | `#FFFFFF` | `#1C1C1C` | Cards, inputs, timer                                |
| `--color-muted`      | `#F1F1F1` | `#262626` | Secondary areas, paused timer, table headers        |
| `--color-ink`        | `#111111` | `#EFEFEF` | Text, progress bar fill                             |
| `--color-ink-muted`  | `#6B6B6B` | `#A0A0A0` | Secondary text, disabled and paused outlines        |
| `--color-border`     | `#111111` | `#D6D6D6` | 2 px outlines                                       |
| `--color-shadow`     | `#111111` | `#3C3C3C` | Hard shadows                                        |
| `--color-invert-bg`  | `#111111` | `#EFEFEF` | Inverted elements (expired timer, selected options) |
| `--color-invert-ink` | `#FFFFFF` | `#121212` | Text on inverted elements                           |
| `--color-accent`     | `#FFD43B` | `#E6BF35` | The single accent (yellow), see rules               |
| `--color-on-accent`  | `#111111` | `#111111` | Text on the accent (always dark)                    |

Accent uses (exhaustive): primary buttons, blocking screen title highlight, timer warning state, progress bar under 1 minute left, configuration warning indicator and banners.

## Typography

- `--font-sans`: `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
- `--font-mono`: `ui-monospace, "SF Mono", "Cascadia Mono", "Roboto Mono", Menlo, Consolas, monospace`
- No web fonts.
- Times and durations: `--font-mono`, `font-variant-numeric: tabular-nums`, weight 700.

| Token            | Size / line-height | Weight                                | Use                  |
| ---------------- | ------------------ | ------------------------------------- | -------------------- |
| `--text-display` | 40 / 44 px         | 800                                   | "Time's up."         |
| `--text-h1`      | 28 / 32 px         | 800                                   | Page titles          |
| `--text-h2`      | 20 / 26 px         | 800                                   | Section titles       |
| `--text-body`    | 15 / 22 px         | 400                                   | Default              |
| `--text-small`   | 13 / 18 px         | 400-600                               | Labels, meta         |
| `--text-tiny`    | 11 / 14 px         | 700, uppercase, letter-spacing 0.06em | Chips, table headers |

In the content script shadow root, sizes are applied in `px` (never `rem`).

## Spacing

4 px base: `--space-1` 4, `--space-2` 8, `--space-3` 12, `--space-4` 16, `--space-5` 24, `--space-6` 32, `--space-7` 48 (px).

## Borders, radius, shadows

| Token           | Value                                                     |
| --------------- | --------------------------------------------------------- |
| `--border`      | `2px solid var(--color-border)`                           |
| `--radius-sm`   | `8px` (buttons, inputs, inner boxes)                      |
| `--radius-md`   | `12px` (cards, dialogs, popup)                            |
| `--radius-pill` | `999px` (chips, timer, progress bars, switches)           |
| `--shadow-sm`   | `2px 2px 0 var(--color-shadow)`                           |
| `--shadow-md`   | `4px 4px 0 var(--color-shadow)`                           |
| `--shadow-lg`   | `6px 6px 0 var(--color-shadow)` (blocking card)           |
| `--focus-ring`  | `3px solid var(--color-ink-muted)`, `outline-offset: 2px` |

## Motion

- `--duration-fast`: 100 ms, `--easing`: `ease-out`.
- Only transforms and shadow offsets animate. Under `prefers-reduced-motion: reduce`, no movement.
