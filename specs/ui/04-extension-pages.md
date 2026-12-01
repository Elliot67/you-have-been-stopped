# 04 - Extension pages

All pages: `--color-bg` background, single column, fluid down to 320 px.

## Popup

- Width 360 px on desktop; 100% on Firefox Android (full page). Outer `--border` + `--radius-md` on desktop only.

```
┌──────────────────────────────────┐
│ You Have Been Stopped            │  title 700
│                                  │
│ ┌──────────────────────────────┐ │
│ │ youtube.com          (VIDEO) │ │  current page card
│ │ Left in this period     4:12 │ │
│ │ (████████████████░░░░░)      │ │  yellow: under 1 minute left
│ │ Resets today at 12:00        │ │
│ └──────────────────────────────┘ │
│                                  │
│ GROUPS                           │  --text-tiny, ink-muted
│ Social           0:00  (██████) │  black fill
│ Video (!)        4:12  (████░░) │  (!) = warning indicator
│ News            22:30  (██░░░░) │
│ Shopping          off            │  disabled: ink-muted
│                                  │
│ [⚙ Settings]   [▦ Statistics]   │  secondary buttons, bottom of the popup
└──────────────────────────────────┘
```

- Settings and Statistics buttons sit at the bottom of the popup, side by side (icon + label), always visible.

- Untracked page: card shows the host and a primary "Add to group" button, which expands into a list of groups + "New group".
- No group: empty state card instead of the list.
- Firefox missing access: accent banner at the top.

## Settings

- Max-width 720 px, centered. Page title, then sections separated by `--space-7`.

```
Settings
────────
GROUPS                                   [+ New group]
┌──────────────────────────────────────────────────┐
│ Social        [●  ]  15 min / day   4:12 left  ✎ │  card per group
└──────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────┐
│ Video (!)     [●  ]  1 h / 12 h     58:00 left ✎ │
└──────────────────────────────────────────────────┘

GENERAL
  Match all subdomains            [  ○]
  Bypass durations                [30 s] [1 min] [5 min] [+]
  Show countdown timer            [●  ]
  Timer corner                    [TL|TR|BR|BL]

DATA
  [Export]  [Import]
```

- "+ New group" is the page's primary (yellow) button; everything else is secondary.
- Editing a group replaces the list by the edit form (same page, "Back" link), so it works the same on mobile:
  Name, enabled switch, sites textarea with syntax help (collapsible), budget (hours + minutes inputs), period (segmented: 1 h / 12 h / 1 day / 1 week), active days (weekday picker), block mode (segmented: Blocking screen / Black and white), warnings banner, then [Save] (primary) [Cancel] (ghost) and a separated [Delete group] (inline confirmation).

## Statistics

- Table in a card on wide screens (bordered cells, `--color-muted` header with `--text-tiny`), one card per group under 640 px.
- "Restart" per row (secondary small button), "Restart all" at the bottom (inline confirmation).

## Onboarding (Firefox access)

- Single centered card: title "One more step", short explanation (why access to all sites is needed, nothing leaves the device), primary "Grant access" button, success state once granted.
