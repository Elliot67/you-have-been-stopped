# 04 - Extension pages

All pages: `--color-bg` background, single column, fluid down to 320 px.

## Popup

- Width 360 px on desktop; 100% on Firefox Android (full page). The popup page itself has no border radius (Chrome popups cannot be rounded); inner elements keep theirs.

```
┌──────────────────────────────────┐
│ You Have Been Stopped            │  title 800
│ ∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿ │  sky wavy separator
│ ┌──────────────────────────────┐ │
│ │ youtube.com          (VIDEO) │ │  current page card
│ │ Left in this period     4:12 │ │
│ │ (████████████████░░░░░)      │ │  orange: under 1 minute left
│ │ Resets today at 12:00        │ │
│ └──────────────────────────────┘ │
│                                  │
│ ■ Groups                         │  section title, sky marker
│ Social           0:00  (██████) │  black fill
│ Video (!)        4:12  (████░░) │  (!) = warning indicator
│ News            22:30  (██░░░░) │
│ Shopping          off            │  disabled: ink-muted
│                                  │
│ [⚙ Settings                   ] │  secondary button, bottom of the popup
└──────────────────────────────────┘
```

- The Settings button sits at the bottom of the popup, full width (icon + label), always visible.

- Untracked page: card shows the host and a primary "Add to group" button, which expands into a list of groups + "New group".
- No group: a single muted sentence pointing to the Settings button instead of the list (no card, no creation button).
- Firefox missing access: warning banner (`.banner`) at the top.

## Settings

- Max-width 720 px, centered. Page title, then sections separated by `--space-7`.

```
Settings
∿∿∿∿∿∿∿∿
■ Groups                                 [+ New group]
┌──────────────────────────────────────────────────┐
│ [●  ]  Social                                  ✎ │  card per group
│        15 min / day                              │  small, muted
└──────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────┐
│ [●  ]  Video (!)                               ✎ │  (!) = warning indicator
│        1 h / 12 h                                │
└──────────────────────────────────────────────────┘

■ General
  Match all subdomains            [  ○]
  Bypass durations                                   3 / 5
  [+30 s ×] [+1 min ×] [+5 min ×]
  [   5 | s |▓min▓]  [+ Add]      value + unit share one outline, all 40 px high
  Show countdown timer            [●  ]
  Timer corner                    [TL|TR]
                                  [BL|BR]   2x2 grid laid out like the screen

■ Data
  [↓ Export]  [↑ Import]       download / upload icons
```

- "+ New group" is the page's primary (yellow) button; everything else is secondary.
- `■` = section title marker (`.section-title`), sky square. The page title is followed by the sky wavy separator.
- Group row: [switch] [name + warning indicator, budget per period below in `--text-small` `--color-ink-muted`] [edit icon button on the right]. No time left here (the popup shows it).
- Toggling a group on or off changes no layout, only colors: a disabled group card has a dashed muted outline and no shadow (same language as disabled buttons), its title in `--color-ink-soft`.
- A group with a questionable configuration shows no warning text and no orange card border: only the warning indicator inline right after its name, whose accessible name and tooltip list the warnings.
- Editing a group replaces the list by the edit form (same page, "Back" link), so it works the same on mobile:
  Name, enabled switch, sites textarea with syntax help (collapsible), budget (hours + minutes inputs), period (select: 30 min / 1 h / 2 h / 3 h / 4 h / 6 h / 8 h / 12 h / 1 day / 1 week, with the help sentence of the selected period below), active days (weekday picker), block mode (segmented: Blocking screen / Black and white), then [Save] (primary) [Cancel] (ghost) and a separated [Delete group] (destructive, red, inline confirmation).
- Warnings in the form: each one under the field it concerns (name; sites; budget; active days), with the field label highlighted in orange and followed by the warning indicator (see [02](./02-components.md)). Above [Save], a banner says the group has N things to check and can still be saved. Warnings never prevent saving.

## Onboarding (Firefox access)

- Single centered card: title "One more step", short explanation (why access to all sites is needed, nothing leaves the device), primary "Grant access" button, success state once granted.
