# 02 - Components

Shared Vue components in `components/` (extension pages) and reused styles in the content script UI. Only tokens from [01](./01-design-tokens.md).

## Button

| Variant                 | Fill                                          | Text                     | Use                               |
| ----------------------- | --------------------------------------------- | ------------------------ | --------------------------------- |
| Primary                 | `--color-accent`                              | `--color-on-accent`, 700 | One per screen at most            |
| Secondary               | `--color-surface`                             | `--color-ink`, 600       | Everything else                   |
| Destructive             | `--color-invert-bg`                           | `--color-invert-ink`     | Delete, restart (after confirm)   |
| Ghost (links, tertiary) | none, no border, no shadow, underlined (2 px) | `--color-ink`            | "Close tab", "Settings", "Cancel" |

- `--border`, `--radius-sm`, `--shadow-sm`, height 40 px (44 px on touch, `@media (pointer: coarse)`), padding `0 var(--space-4)`.
- Hover: `translate(-1px, -1px)` + `--shadow-md`. Active: `translate(2px, 2px)` + no shadow.
- Disabled: `--color-surface` fill, `--color-ink-muted` text and dashed outline, no shadow, no movement.
- Icon button: 32 px square, same rules.

## Inputs

- Text, number, select, textarea: `--color-surface`, `--border`, `--radius-sm`, no shadow at rest, `--shadow-sm` on focus + focus ring.
- Label above (`--text-small`, 600), help text below in `--color-ink-muted`.
- Sites textarea: `--font-mono`; invalid lines marked in a left gutter with an accent `!` marker.
- Duration (budget): two number inputs side by side, hours (`h` suffix, 0-168) and minutes (`min` suffix, 0-59), each with its suffix block sharing the border. Stored as total minutes.

## Switch

- Track 44×24 px, `--border`, `--radius-pill`. Off: `--color-muted` track. On: `--color-invert-bg` track, knob `--color-surface`.

## Weekday picker and segmented control

- Row of bordered options sharing one outline (`--radius-sm`). Selected option: `--color-invert-bg` fill, `--color-invert-ink` text (never yellow).
- Weekday picker: 7 options (S M T W T F S, localized). Segmented control: period, timer corner, block mode.

## Card

- `--color-surface`, `--border`, `--radius-md`, `--shadow-md`, padding `--space-4` (`--space-5` on wide screens).

## Chip

- Pill: `--color-surface` fill, `--border`, `--radius-pill`, `--text-tiny`, padding `2px 9px`. Used for group names.

## Progress bar

- Height 12 px, `--border`, `--radius-pill`, track `--color-surface`, fill `--color-ink`.
- Under 1 minute left: fill `--color-accent` with a 2 px border on its right edge.

## Warning indicator and banner

- Indicator: 16 px accent circle with a bold `!`, `--border`, next to a group name; accessible label lists the warnings.
- Banner: card with `--color-accent` fill and `--color-on-accent` text, `!` + text + optional secondary button.

## Inline confirmation

- Destructive actions transform the button into "Are you sure? [Cancel] [Delete]" in place. No modal.

## Empty state

- Dashed-border card (`--color-ink-muted`), one sentence and one primary button ("Create your first group").

## Icons

- Inline SVG, 16-20 px, stroke 2-2.5 px, `currentColor`, copied from Lucide (ISC license) as needed: settings, chart, plus, trash, x, external-link.
