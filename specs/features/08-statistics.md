# 08 - Statistics

## Goal

A simple view of time spent per group, modelled on LeechBlock's statistics page (a table, no history, no charts), plus bypass figures.

## Content

One row (or card on small screens) per group:

| Column     | Meaning                                                                                 |
| ---------- | --------------------------------------------------------------------------------------- |
| Group      | Name                                                                                    |
| Since      | When statistics started for this group (creation or last restart)                       |
| Total time | All time spent on the group's sites since then, including inactive days and bypass time |
| Per week   | Average per week                                                                        |
| Per day    | Average per day                                                                         |
| Left now   | Remaining time in the current period                                                    |
| Bypasses   | Number of bypasses and total extra time                                                 |
| Restart    | Resets this group's statistics                                                          |

Plus a "Restart all" action (confirmation inside the page).

Reachable from the popup and the settings page.

## Out of scope

Day-by-day history, charts, per-site breakdown.
