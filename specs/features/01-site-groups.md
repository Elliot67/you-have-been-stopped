# 01 - Site groups

## Goal

Let the user define named groups of websites sharing a single time budget.

## A group has

| Setting     | Default         | Description                                                                   |
| ----------- | --------------- | ----------------------------------------------------------------------------- |
| Name        |                 | e.g. "Social"                                                                 |
| Enabled     | on              | A disabled group is neither tracked nor blocked                               |
| Sites       | empty           | List of site patterns, one per line                                           |
| Budget      | 15 min          | Time allowed per period, entered in hours and minutes (e.g. 1 h 30 min)       |
| Period      | 1 day           | See below                                                                     |
| Active days | all             | Days of the week on which the limit applies                                   |
| Block mode  | Blocking screen | Blocking screen, black and white or separate page, see [03](./03-blocking.md) |

## Site list

One pattern per line. Same syntax as LeechBlock NG, reduced to:

| Syntax        | Meaning                                                                                                      | Example                          |
| ------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| `domain`      | The site, with or without `www.` (the whole host name: `example.com` does not cover `example.community.org`) | `reddit.com`                     |
| `domain/path` | Only pages whose address starts with this path                                                               | `youtube.com/shorts`             |
| `*`           | Any text, without crossing a `/`                                                                             | `*.reddit.com`, `x.com/*/status` |
| `**`          | Any text, including `/`                                                                                      | `example.com/**/comments`        |
| `+pattern`    | Exception: never tracked nor blocked                                                                         | `+reddit.com/r/programming`      |
| `#text`       | Comment, ignored                                                                                             | `# work stuff`                   |

- By default `reddit.com` covers `reddit.com` and `www.reddit.com` only, like LeechBlock. Other subdomains are added with `*.reddit.com`, or by turning on the global setting **Match all subdomains** (see [07](./07-settings.md)).
- `http://`, `https://`, a leading `www.` and a trailing `/` are ignored when typed.
- Exceptions win over the other patterns of the same group.
- Only web pages (`http` / `https`) can be tracked.

## Periods

A shorter list than LeechBlock:

| Period     | Resets                           |
| ---------- | -------------------------------- |
| 30 minutes | On the hour and on the half hour |
| 1 hour     | Every hour, on the hour          |
| 2 hours    | At 00:00, 02:00, 04:00...        |
| 3 hours    | At 00:00, 03:00, 06:00...        |
| 4 hours    | At 00:00, 04:00, 08:00...        |
| 6 hours    | At 00:00, 06:00, 12:00 and 18:00 |
| 8 hours    | At 00:00, 08:00 and 16:00        |
| 12 hours   | At 00:00 and 12:00               |
| 1 day      | At midnight                      |
| 1 week     | Sunday at midnight               |

All times are local: periods up to 12 hours are aligned on midnight. Reset times are not configurable.

## Active days

- Shown starting on the first day of the week of the user's region (Monday in France, Sunday in the US). An "Every day" button selects all days at once.
- On a day that is not checked, the group never blocks, and time spent does not consume the budget.

## A site in several groups

- Time spent counts toward **every** matching group.
- The page is blocked as soon as **one** matching group is expired.
- The timer shows the **smallest** remaining time.

## Editing

- Create, rename, edit, enable / disable, delete. No manual ordering.
- Every change applies immediately, at any time, including while a site is blocked.
- Lowering the budget below the time already used blocks immediately; raising it unblocks immediately.
- Changing the period starts a new period with zero usage.
- Deleting a group also deletes its usage.

## Questionable configurations

A configuration that looks wrong can always be **saved**, so the user is never stuck. A visible warning tells them something looks off: a warning indicator next to the group name in the list and in the popup, and in the edit form a message under the field concerned:

| Case                 | Behaviour                                        | Warning                                                    |
| -------------------- | ------------------------------------------------ | ---------------------------------------------------------- |
| No site              | Group does nothing                               | "This group has no sites"                                  |
| Invalid pattern line | Line ignored                                     | Line highlighted, "N lines are ignored"                    |
| Budget of 0          | Sites are always blocked (bypass still possible) | "Budget is 0: these sites are always blocked"              |
| Budget >= period     | Group never blocks                               | "Budget is as long as the period: this group never blocks" |
| No active day        | Group never blocks                               | "No active day: this group never blocks"                   |
| Empty name           | Shown as "Untitled group"                        | "This group has no name"                                   |
