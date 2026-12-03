# 07 - Settings

## Goal

A full page to manage groups and the few global settings. Always editable, with no password, lock or delay.

## Intro

- At the top of the page, above the "Settings" title: the extension name, a one-line description of what it does, and Mike checking his watch.

## First launch

- No group exists. The settings page shows an empty state inviting the user to create their first group; the popup points to the settings.
- No example group, no welcome tour.
- If the extension does not have access to all websites (Firefox, or Chrome site access restricted by the user), the same banner as in the popup is shown; its "Grant access" button opens the onboarding page in this tab, the only place that asks for access (see [09](./09-platforms.md)).

## Groups

- List of groups: enabled switch, name, budget and period. When the configuration looks wrong, a warning indicator next to the name lists the warnings (as its tooltip and accessible name). The time left is shown in the popup, not in this list.
- Open a group to edit it, create a new group. Groups are listed by creation date; no reordering.
- Edit form: every group setting from [01](./01-site-groups.md), with a short help for the site syntax and the period. Each warning is shown under the field it concerns, and a summary above the "Save" button says how many things need checking. Warnings appear only on non-pristine fields: once a field has been changed and left, or after a submit (which makes every field non-pristine). When editing an existing group, every field starts non-pristine, so its warnings show at once. They never block saving, but the submit that reveals hidden warnings does not save (focus moves to the first one); the next submit saves.
- Changes are saved explicitly ("Save" button), even if warnings remain.

## Global settings

| Setting              | Default                                                 |
| -------------------- | ------------------------------------------------------- |
| Match all subdomains | off                                                     |
| Bypass durations     | 30 s, 1 min, 5 min (0 to 5 durations, from 1 s to 24 h) |
| Show countdown timer | on                                                      |
| Timer corner         | top-left                                                |

## Import / export

- Export groups and settings to a JSON file; import from such a file (replaces current groups and settings after confirmation).
- Time used is not exported.

## Languages

- English by default, French available (machine translation to begin with). Follows the browser language.
