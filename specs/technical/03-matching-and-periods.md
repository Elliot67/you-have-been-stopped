# 03 - Matching and periods

Both are pure modules ported from LeechBlock's `common.js`.

## Pattern compilation (`utils/patterns.ts`)

Port of `getRegExpSites()` and `patternToRegExp()`, reduced.

```ts
interface CompiledGroup {
  block: RegExp | null;
  allow: RegExp | null;
  invalidLines: number[];
}
function compileSites(sites: string, matchAllSubdomains: boolean): CompiledGroup;
function matchesGroup(url: string, compiled: CompiledGroup): boolean;
```

Algorithm (per line, split on whitespace):

1. Skip empty lines and lines starting with `#`.
2. `+` prefix → allow list, else block list.
3. Normalize: strip `http(s)://`, a leading `www.`, a trailing `/`.
4. `patternToRegExp`:
   - subdomain prefix: `([^/]*\.)?` if `matchAllSubdomains`, else `(www\.)?`
   - escape `.|?+^$()[]{}\`
   - URI-encode non-ASCII characters
   - `*+` → `.+`, `**` → `.*`, `*` → `[^/]*`
   - deviation from LeechBlock: a pattern without `/` (host only) gets `(?=[:/?#]|$)`, so it matches the whole host name, not a prefix of a longer one (`example.com` does not match `example.community.org`)
5. Lines rejected (added to `invalidLines`): containing spaces after normalization, unsupported LeechBlock prefixes (`~`, `>`, `FILE`), or failing `new RegExp`.
6. Final regexps: `^https?:\/+([\w:]+@)?(p1|p2|...)`, case-insensitive. Prefix match.

`matchesGroup` = `block.test(url) && !allow?.test(url)`. Only `http:` / `https:` URLs are ever tested.

## Periods (`utils/periods.ts`)

Port of `getTimePeriodStart(now, limitPeriod, limitOffset)` with `limitOffset = 0`:

```ts
function getPeriodStart(nowMs: number, periodSeconds: number): number; // epoch ms
function getPeriodEnd(nowMs: number, periodSeconds: number): number;
```

- `periodStart = now - (now % period)`; for periods > 1 h, adjust by the local timezone offset (`Date#getTimezoneOffset()` at `now`), and for weekly periods subtract 4 days so weeks start on Sunday (epoch is a Thursday); then correct boundaries with the two `while` loops as LeechBlock does.
- Periods: 30 min, 1 h, 2 h, 3 h, 4 h, 6 h, 8 h, 12 h, 1 day, 1 week (`1800`, `3600`, `7200`, `10800`, `14400`, `21600`, `28800`, `43200`, `86400`, `604800` s). Every one divides a day (or is a week), so the same computation covers them all.
- Results in local time: 30 min → on the hour and the half hour, 1 h → on the hour, 2 h to 12 h → aligned on midnight (2 h: 00:00, 02:00, 04:00...; 12 h: 00:00 / 12:00), 1 day → midnight, 1 week → Sunday midnight.
- DST: uses the offset at `now`, like LeechBlock, accepted as is: on the two DST days (and the weeks containing them) periods from 2 h to 1 week are shifted by one hour, so usage resets once more around 02:00-03:00; in half-hour timezones hourly periods start at :30. Tests cover both DST transitions.

## Active days

`isActiveDay(group, nowMs)` → `group.activeDays[new Date(nowMs).getDay()]`.
