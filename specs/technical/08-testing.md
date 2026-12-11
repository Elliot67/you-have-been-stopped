# 08 - Testing

Two levels only: **unit** and **end-to-end**. No component tests.

## Unit tests (Vitest)

- `vitest.config.ts` with `WxtVitest()` from `wxt/testing/vitest-plugin`: in-memory fake `browser` (`@webext-core/fake-browser`, real `storage` behaviour), WXT config and aliases. `fakeBrowser.reset()` in `beforeEach`.
- Time controlled with `vi.useFakeTimers()` / `vi.setSystemTime()`; timezone fixed to `Europe/Paris` (has DST) in `vitest.config.ts` (plus dedicated DST cases).
- Files: `*.test.ts` next to the module.
- Scope (logic only, no Vue):
  - `patterns`: LeechBlock syntax examples (`*`, `**`, `*+`, `+exception`, `#comment`, `www`, subdomains on/off, paths, non-ASCII, invalid lines).
  - `periods`: each period, boundaries, DST both ways, weekly start on Sunday.
  - `accounting`: counting rule, gap capping, dedup, lazy reset, inactive days, clock going backward, expiry.
  - Bypass: grant, consumption, expiry, multi-group grant, drop on reset, rejected duration.
  - `validation`: each warning.
  - `storage`: migrations, import/export validation.

## End-to-end tests (Playwright, Chrome only)

- Follows the [WXT Playwright example](https://wxt.dev/guide/essentials/e2e-testing.md): fixture in `tests/e2e/fixtures.ts` launching Playwright's Chromium (`channel: 'chromium'`, headless) with a persistent context and `--load-extension=.output/chrome-mv3`; it exposes `context`, `background` (service worker) and `extensionId`. `npm run test:e2e` builds before running.
- Test sites: no server. Requests to real-looking URLs (e.g. `https://www.reddit.com/**`) are answered with local HTML through `context.route(...)` + `route.fulfill(...)`; the content script still sees the real URL. Shared HTML fixtures go in `tests/e2e/pages/`.
- Extension pages are opened directly: `chrome-extension://${extensionId}/popup.html`. Opened as a tab, the popup would find itself as the current tab, so `openPopup()` in `pages.spec.ts` patches `tabs.query` with an init script to return the site tab.
- Texts are compared through `message(background, key)` (helpers), because Chromium ignores `--lang` on macOS and follows the system language.
- `screenshots.spec.ts` is a visual review helper, skipped unless `SCREENSHOTS_DIR` is set: it captures every screen in light and dark, desktop and mobile widths.
- Time is not waited for: tests seed groups and usage through the service worker (`context.serviceWorkers()[0].evaluate(...)` writing to storage), e.g. usage = budget - 3 s.
- Scenarios:
  - Tracked page shows the timer; untracked page shows nothing.
  - Usage grows on the active tab and stops when another tab is activated.
  - Expiry shows the overlay on all tabs of the group; clicks, scroll and keys are blocked; a playing video is paused.
  - Already expired site is blocked on load, without content flash.
  - Bypass: buttons disabled 5 s, +30 s unblocks all tabs, overlay returns once consumed.
  - Mike shows on the blocking screen and is never a broken image, even on a site with a strict CSP.
  - On a short screen the blocking screen scrolls, the page does not.
  - After a bypass the page is back at its scroll position (document scroll, and `html, body { height: 100% }`).
  - Lost replies (Firefox: page frozen in the back/forward cache, extension process killed): `loseReplies()` replaces `chrome.runtime.sendMessage` in the content script's isolated world (Chrome DevTools Protocol), so messages reach the background but get no reply. A lost heartbeat reply does not stop the heartbeats (the page is still blocked on time), and a page back from the back/forward cache asks for its state at once. The back/forward cache is off in Playwright's Chromium: the `backForwardCache` fixture option turns it on.
  - Grayscale mode applied on expiry, page still usable, timer shows `0:00`.
  - Separate page mode: expired site goes to `blocked.html`, bypass after 5 s brings the tab back, the separate page returns once the extra time is consumed.
  - SPA navigation into and out of a tracked path.
  - Settings: create, edit (with warnings), delete a group; popup "Add to group".
  - Missing access (flag forced in storage): the settings show the access banner, whose button leads to the onboarding page; once access is granted, its "Open settings" button replaces the tab with the settings.
  - Chrome site access set to "On click" in `chrome://extensions`: the settings show the access banner; back to "On all sites": it goes away.
  - Period reset unblocks (seeded `periodStart` in the past).

## Firefox desktop and Firefox Android

Manual checklist before each release, run with `wxt -b firefox` and `web-ext run -t firefox-android` (device over ADB):

| Scenario                                              | Firefox | Firefox Android |
| ----------------------------------------------------- | ------- | --------------- |
| Time counts on active tab only                        | ☐       | ☐               |
| Switching window / app stops counting                 | ☐       | ☐               |
| Overlay blocks interaction, pauses media              | ☐       | ☐               |
| Grayscale mode applied and removed                    | ☐       | ☐               |
| Separate page: redirect, bypass, back to the site     | ☐       | ☐               |
| Bypass wait + buttons                                 | ☐       | ☐               |
| Timer visible and collapsible                         | ☐       | ☐               |
| Popup / settings usable                               | ☐       | ☐ (portrait)    |
| Host permission onboarding                            | ☐       | ☐               |
| Mike on the blocking screen of a strict CSP site      | ☐       | ☐               |
| Popup shows the current page and "Add to group"       | ☐       | ☐               |
| Export downloads a file, import accepts it            | ☐       | ☐               |
| Background suspended then resumed keeps correct usage | ☐       | ☐               |

Chrome manual check: site access set to "On click" in `chrome://extensions`, then "Grant access" on the onboarding page restores access to all sites (native prompt, not reachable from Playwright).
