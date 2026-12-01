# 08 - Testing

Two levels only: **unit** and **end-to-end**. No component tests.

## Unit tests (Vitest)

- `vitest.config.ts` with `WxtVitest()` from `wxt/testing/vitest-plugin`: in-memory fake `browser` (`@webext-core/fake-browser`, real `storage` behaviour), WXT config and aliases. `fakeBrowser.reset()` in `beforeEach`.
- Time controlled with `vi.useFakeTimers()` / `vi.setSystemTime()`; timezone fixed via `TZ` env in the test script (plus dedicated DST cases).
- Files: `*.test.ts` next to the module.
- Scope (logic only, no Vue):
  - `patterns`: LeechBlock syntax examples (`*`, `**`, `*+`, `+exception`, `#comment`, `www`, subdomains on/off, paths, non-ASCII, invalid lines).
  - `periods`: each period, boundaries, DST both ways, weekly start on Sunday.
  - `accounting`: counting rule, gap capping, dedup, lazy reset, inactive days, clock going backward, expiry.
  - Bypass: grant, consumption, expiry, multi-group grant, drop on reset, rejected duration.
  - `validation`: each warning.
  - `storage`: migrations, import/export validation.

## End-to-end tests (Playwright, Chrome only)

- Follows the [WXT Playwright example](https://wxt.dev/guide/essentials/e2e-testing.md): fixture launching Chromium with a persistent context and `--load-extension=.output/chrome-mv3`, extension built before the run.
- Test sites: static HTML pages in `tests/e2e/pages/` served by a local server; fake hostnames (`social.test`, `video.test`) mapped with `--host-resolver-rules`.
- Time is not waited for: tests seed groups and usage through the service worker (`context.serviceWorkers()[0].evaluate(...)` writing to storage), e.g. usage = budget - 3 s.
- Scenarios:
  - Tracked page shows the timer; untracked page shows nothing.
  - Usage grows on the active tab and stops when another tab is activated.
  - Expiry shows the overlay on all tabs of the group; clicks, scroll and keys are blocked; a playing video is paused.
  - Already expired site is blocked on load, without content flash.
  - Bypass: buttons disabled 5 s, +30 s unblocks all tabs, overlay returns once consumed.
  - Grayscale mode applied on expiry, page still usable, timer shows `0:00`.
  - SPA navigation into and out of a tracked path.
  - Settings: create, edit (with warnings), delete a group; popup "Add to group".
  - Period reset unblocks (seeded `periodStart` in the past).

## Firefox desktop and Firefox Android

Manual checklist before each release, run with `wxt -b firefox` and `web-ext run -t firefox-android` (device over ADB):

| Scenario                                              | Firefox | Firefox Android |
| ----------------------------------------------------- | ------- | --------------- |
| Time counts on active tab only                        | ☐       | ☐               |
| Switching window / app stops counting                 | ☐       | ☐               |
| Overlay blocks interaction, pauses media              | ☐       | ☐               |
| Grayscale mode applied and removed                    | ☐       | ☐               |
| Bypass wait + buttons                                 | ☐       | ☐               |
| Timer visible and collapsible                         | ☐       | ☐               |
| Popup / settings / stats usable                       | ☐       | ☐ (portrait)    |
| Host permission onboarding                            | ☐       | ☐               |
| Background suspended then resumed keeps correct usage | ☐       | ☐               |
