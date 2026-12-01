# 07 - Settings

## Goal

A full page to manage groups and the few global settings. Always editable, with no password, lock or delay.

## First launch

- No group exists. The settings page and the popup show an empty state inviting the user to create their first group.
- No example group, no welcome tour.
- On Firefox, if the extension was not granted access to websites, a banner explains why it is needed with a "Grant access" button (see [09](./09-platforms.md)).

## Groups

- List of groups: name, enabled switch, budget and period, time used in the current period, warning icon if the configuration looks wrong.
- Open a group to edit it, create a new group. Groups are listed by creation date; no reordering.
- Edit form: every group setting from [01](./01-site-groups.md), with a short help for the site syntax and inline warnings.
- Changes are saved explicitly ("Save" button), even if warnings remain.

## Global settings

| Setting              | Default            |
| -------------------- | ------------------ |
| Match all subdomains | off                |
| Bypass durations     | 30 s, 1 min, 5 min |
| Show countdown timer | on                 |
| Timer corner         | top-left           |

## Import / export

- Export groups and settings to a JSON file; import from such a file (replaces current groups and settings after confirmation).
- Usage and statistics are not exported.

## Languages

- English by default, French available (machine translation to begin with). Follows the browser language.
