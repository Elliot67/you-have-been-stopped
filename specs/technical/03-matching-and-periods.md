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
- Results in local time: 1 h → on the hour, 12 h → 00:00 / 12:00, 1 day → midnight, 1 week → Sunday midnight.
- DST: uses the offset at `now`, like LeechBlock; tests must cover both DST transitions.

## Active days

`isActiveDay(group, nowMs)` → `group.activeDays[new Date(nowMs).getDay()]`.
