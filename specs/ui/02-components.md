# 02 - Components

Shared Vue components in `components/` (extension pages) and reused styles in the content script UI. Only tokens from [01](./01-design-tokens.md).

## Button

| Variant                 | Fill                                                                           | Text                     | Use                               |
| ----------------------- | ------------------------------------------------------------------------------ | ------------------------ | --------------------------------- |
| Primary                 | `--color-accent`                                                               | `--color-on-accent`, 700 | One per screen at most            |
| Secondary               | `--color-surface`                                                              | `--color-ink`, 600       | Everything else                   |
| Destructive             | `--color-danger` (red)                                                         | `--color-on-danger`, 700 | Delete group, import "Replace"    |
| Ghost (links, tertiary) | none, no border, no shadow, underlined (2 px), wavy underline on hover / focus | `--color-ink`            | "Close tab", "Settings", "Cancel" |

- `--border`, `--radius-sm`, `--shadow-sm`, height 40 px (44 px on touch, `@media (pointer: coarse)`), padding `0 var(--space-4)`.
- Hover: `translate(-1px, -1px)` + `--shadow-md`. Active: `translate(2px, 2px)` + no shadow.
- Disabled: `--color-surface` fill, `--color-ink-muted` text and dashed outline, no shadow, no movement.
- Icon button: 32 px square, same rules.

## Inputs

- Text, number, select, textarea: `--color-surface`, `--border`, `--radius-sm`, no shadow at rest, `--shadow-sm` on focus + focus ring.
- Label above (`--text-small`, 600), help text below in `--color-ink-muted`.
- Select (`.select`): native `<select>` with `appearance: none`, same height as the other inputs, a Lucide chevron-down icon on the right (`pointer-events: none`). Used for the period, with one help sentence below for the selected period only.
- Field with a warning: the label gets an orange highlight (`--color-warning` background behind the label text, `--color-on-warning` text, 4 px radius) followed by the warning indicator; the message sits right under the field in a small box (`--color-warning-soft` background, `--color-ink` text, `--radius-sm`, 13 px, weight 600).
- Sites textarea: `--font-mono`; invalid lines marked in a left gutter with an orange (`--color-warning`) `!` marker. Comment lines (`# ...`) in `--color-ink-muted`, as a progressive enhancement: CSS Custom Highlight API on `OpaqueRange`s (`textarea.createValueRange()`, Chromium only for now, not yet standard); other browsers show them uncolored.
- Duration (budget): two number inputs side by side, hours (`h` suffix, 0-168) and minutes (`min` suffix, 0-59), each with its suffix block sharing the border. Stored as total minutes.

## Switch

- Track 44×24 px, `--border`, `--radius-pill` (6 px). Off: `--color-muted` track. On: `--color-invert-bg` track, knob `--color-surface` (3 px radius).
- The state never relies on the knob position alone (Atlassian pattern): a check mark (on) or a small cross (off) inside the track. No "On" / "Off" text. The associated text shows the state by color only, never by font weight (no width jump): label in `--color-ink` when on, `--color-ink-soft` when off (`.switch-label--off`); description under it in `--color-ink-soft` when on (`.switch-help--on`), `--color-ink-muted` when off.

## Weekday picker and segmented control

- Row of bordered options sharing one outline (`--radius-sm`). Selected option: `--color-invert-bg` fill, `--color-invert-ink` text (never yellow).
- Weekday picker: 7 separate square tiles (40 px, shrinking on narrow screens) with localized narrow labels, starting on the first day of the week of the browser's region (`utils/week.ts`: `Intl.Locale` week info, else CLDR region list; Monday by default). Active day: `--color-green` fill, solid border, hard shadow, bold. Inactive day: surface, dashed `--color-ink-muted` border and text. Followed by an "Every day" small secondary button (disabled when all days are on) and a summary line styled like other help text (`--color-ink-muted`: "Active every day", "Active on Monday, Tuesday", "No active day"). No other help sentence. Stored Sunday-first whatever the order.
- Segmented control (block mode): inner lines are the border color showing through 2 px gaps, so it wraps on narrow screens with each row filling the width.
- Timer corner: 2x2 grid with the same look (top corners on the first row), each option with a tiny screen glyph showing the corner; fits any width.

## Card

- `--color-surface`, `--border`, `--radius-md`, `--shadow-md`, padding `--space-4` (`--space-5` on wide screens).

## Chip

- Rounded rectangle: `--color-surface` fill, `--border`, `--radius-pill` (6 px), `--text-tiny`, padding `2px 9px`. Used for group names.

## Progress bar

- Height 12 px, `--border`, `--radius-pill`, track `--color-surface`, fill `--color-ink`.
- Under 1 minute left: fill `--color-warning` (orange) with a 2 px border on its right edge.

## Warning indicator and banner

- Indicator: 16 px orange (`--color-warning`) circle (`--radius-round`) with a bold `!` in `--color-on-warning`, `--border`. Inline right after a group name (settings list, popup) or a field label (group form); next to a group name, its accessible name and tooltip list the warnings.
- Banner (`.banner`): `--color-warning-soft` background, `--color-ink` text (600), `--border`, `--radius-md`, `--shadow-sm`; the warning indicator at the start, then the text and an optional secondary button. Used for the missing access banner (`AccessBanner.vue`, popup and settings), the import error and the group form summary. Text never sits on plain orange.

## Inline confirmation

- Destructive actions transform the button into "Are you sure? [Cancel] [Delete]" in place. No modal. The confirm button is destructive (red), like the trigger when the trigger itself is destructive ("Delete group").

## Empty state

- Dashed-border card (`--color-ink-muted`), one sentence and one primary button ("Create your first group").

## Mike (mascot)

- Mike, a bald police officer with round sunglasses, drawn as a square yellow tile with a hand-drawn ink frame. AVIF 1024 × 1024 with transparent margins, in `assets/media/mike/`. Always on the right of the content it goes with (text on the left).

| Pose     | File               | Meaning               | Where                                                                                                 |
| -------- | ------------------ | --------------------- | ----------------------------------------------------------------------------------------------------- |
| `watch`  | `mike-watch.avif`  | Keeps an eye          | Settings intro (40 % of the width; above the name under 560 px)                                       |
| `stop`   | `mike-stop.avif`   | Stops you             | Blocking screen, right of the status (160 px); between the chips and the title under 560 px           |
| `notice` | `mike-notice.avif` | Has an idea, explains | Onboarding while access is missing, right of the text (40 % of the card); above the text under 560 px |
| `sleep`  | `mike-sleep.avif`  | Everything is fine    | Onboarding once access is granted, same place                                                         |

- No Mike in the popup.
- Decorative: empty `alt`, `aria-hidden`, not draggable. Same images in light and dark (the yellow tile reads on both).
- Extension pages use `MikeIllustration.vue` (`pose`, optional `size` in px, fluid width without it). The blocking screen inlines its image (see [technical 05](../technical/05-content-script.md)).
- The extension icon and favicon are a fifth image, Mike's head in a yellow disc with a thick black outline, transparent corners: `public/icon/<size>.png`, resized from the 1024 × 1024 PNG master `store/logo.png` (also the README logo) (see [technical 07](../technical/07-platforms-permissions.md)).

## Icons

- Inline SVG components (`AppIcon.vue`), 16-20 px, stroke 2-2.5 px, `currentColor`, copied from Lucide (ISC license) as needed: settings, plus, trash, x, external-link, pencil, arrow-left, chevron-down, download (Export), upload (Import). No icon library.

## Page and section titles

Every title has the same treatment and the same single title color (`--color-sky`). No colored highlight behind the text.

- Page title (`h1`): plain `--color-ink` text, followed by the wavy separator.
- Section title (`h2`, `.section-title`): plain `--color-ink` text preceded by a small square marker: 12 px, `--color-sky` fill, `--border`, 3 px radius.
- Wavy separator (`WavySeparator.vue`): a 12 px high wavy line drawn in `--color-sky`, 2.5 px stroke, repeated (never stretched), under the page header of the settings page, the group form and the popup. Decorative (`aria-hidden`).

## Bypass durations editor

- Header: label + counter (`3 / 5`). Chips (`+30 s ×`, 32 px high, `--color-muted` background so they read apart from the white add field) for the current durations, any of them removable (0 allowed).
- Add row, hidden at 5 durations: a number input and a `s` / `min` toggle (segmented look, `min` by default) sharing one outline, then a secondary "Add" button; both exactly 40 px high (44 px on touch). One click adds, no extra step.
- Help text below, replaced by the error, the "no extra time" or the "5 maximum" message when relevant.
