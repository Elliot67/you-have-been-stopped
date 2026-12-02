# TODO (temporary, delete before release)

Progress tracker for the implementation. Updated as work advances.

Legend: `[ ]` todo, `[~]` in progress, `[x]` done.

## Phase 1 - Foundation (main session)

- [x] `wxt.config.ts`: MV3 everywhere, manifest, permissions, Firefox settings
- [x] `utils/types.ts`, `utils/messaging.ts`, `utils/storage.ts`, `utils/i18n.ts`, `utils/periods.ts`, `utils/status.ts`, `utils/display.ts`, `utils/format.ts`
- [x] `assets/styles/tokens.css` + `base.css` (component classes)
- [x] `composables/storage.ts` (`useGroups`, `useSettings`, `useUsage`, `useStats`, `useMissingHostAccess`, `useNow`)
- [x] Shared components: `AppIcon`, `ProgressBar`, `WarningIndicator`, `InlineConfirm`

## Phase 2 - Parallel work (agents)

| Agent      | Scope                                                                   | Status |
| ---------- | ----------------------------------------------------------------------- | ------ |
| utils-core | `patterns.ts`, `validation.ts` + unit tests for patterns/periods/status | [x]    |
| background | `accounting.ts` + tracking engine + bypass + permissions + unit tests   | [x]    |
| content    | Heartbeats, overlay, grayscale, timer                                   | [x]    |
| pages-a    | Popup, statistics page, onboarding page                                 | [x]    |
| pages-b    | Options page (groups list, group form, global settings, import/export)  | [x]    |

## Phase 3 - Integration (main session)

- [x] Migrate i18n to `@wxt-dev/i18n` (`locales/en.yml` / `fr.yml`, typed keys through `t()`)
- [x] Build Chrome + Firefox
- [x] E2E scenarios from `specs/technical/08-testing.md` (17 tests: smoke, tracking, blocking, bypass, grayscale, SPA, period reset, settings, popup, stats)
- [x] Visual check of every screen (Playwright screenshots, light and dark, desktop and 375 px)
- [x] Fixed during integration: background init race wiping usage written right at wake (atomic read of groups + usage); "16:00 of 15:00 used" clamped; dates/times now formatted in the language of the texts
- [x] Full check: `compile`, `format:check`, `test` (232), `test:e2e` (17) all pass
- [x] Code review pass (2 reviewer agents), fixed:
  - options: saving the edit form no longer overwrites changes made elsewhere meanwhile (only changed fields applied, a group deleted elsewhere stays deleted); all writes serialized
  - engine: a gap > 10 s (sleep) credits 0 instead of 10 s; a page load closes the tab interval; no time credited for an interval that starts on a blocked page; leftover bypass dropped when the budget is raised
  - content: states carry `computedAt` (an older reply never overwrites a newer push); first `getState` retried with backoff (Firefox session restore); media inside open shadow roots paused (custom players)
  - import: odd ids (`__proto__`...) regenerated, budget capped at 168 h 59 min; file picker accepts any file (Android greys `.json` otherwise)
  - dates follow the language of the texts (not the browser language when untranslated); keyboard focus kept in inline confirmations
- [x] Specs updated where the implementation deviated or was precised

## Phase 4 - Review 1 feedback (to handle later)

### Settings: group form

- [x] Active days: start the week on the locale's first day (`Intl.Locale#getWeekInfo()` / `weekInfo`, fallback Monday for most locales, Sunday for `en-US`), storage stays Sunday-first
- [x] Active days: add a button to select all days at once

### Settings: group form (review 2)

- [x] Switch: state shown by a check / cross mark in the track; the associated label is slightly softer when off (no On / Off text)
- [x] Active days: separate tiles, active days in green, inactive dashed, plus a summary line ("Active every day")
- [x] Segmented controls (period, block mode) wrap cleanly on narrow screens

### Settings: group list

- [x] A group with invalid rules (invalid lines, no sites...) must stand out in the list, highlighted in orange / yellow, not only the small `!` indicator

### Settings: general

- [x] Timer corner segmented control is broken on mobile (now a 2x2 grid laid out like the screen) (4 long labels overflow): stack, wrap or use a compact corner picker

### Look and feel (all pages)

- [x] Colored page titles (sky / coral / green highlight) and section tags, wavy separator under page headers; specs `00-design-principles.md`, `01-design-tokens.md`, `02-components.md`, `03-in-page-ui.md` updated

- [x] Pills (chips, timer, progress bars, switches...) are too round: make them more rectangular (smaller radius than `--radius-pill`)
- [x] Add a bit more color across pages, everything feels dull
- [x] Use a more orange color for warnings (new token, distinct from the yellow primary accent); update `specs/ui/01-design-tokens.md` and the accent rules

### Settings: bypass durations

- [x] Redesigned editor: 0 to 5 durations, chips removable down to 0, add row with value + s/min toggle in one outline and an Add button, same 40 px height; 0 durations = no bypass on the blocking screen
- [x] Period help in the group form: only the sentence for the selected period

### Content script: timer

- [x] Remove the tooltip (group name, used / budget): only the timer is shown
- [x] Collapsed timer (small circle): a small dot in the middle that blinks slowly while time is counting
- [x] Collapsed timer: the dot turns orange in the warning state (< 1 min), like the timer

### Content script: blocking screen

- [x] 5 s wait: replace the countdown text by a progress bar (e.g. thin bar at the top of the card) filling up over 5 s; buttons stay disabled until it ends
- [x] "+30 s" click: the overlay takes a moment to disappear. Cause: the "+30 s granted" confirmation is deliberately held 800 ms (`GRANTED_CONFIRMATION_MS` in `entrypoints/content/index.ts`) on top of the round trip to the background. Remove or shorten the hold so the page unblocks immediately

### Statistics: removed (decision)

- [x] Statistics removed entirely (page, popup button, `local:stats`, stats accounting, `restartStats` message, locale keys, tests, specs, `CLAUDE.md` index). Nothing to migrate: never released

### Review 3 (UI)

- [x] Popup page: no border radius (Chrome popups are square), inner elements keep theirs
- [x] Warnings redesigned: pale orange box with ink text (no more text on bright orange), orange highlight + "!" indicator on the label of the field concerned, message right under the field, bottom banner only counts them ("N points à vérifier")
- [x] Settings list: no warning text nor orange card, only the "!" indicator after the name (tooltip lists the warnings)
- [x] Settings list row: switch on the left, name + budget below, edit on the right; time left removed; toggling changes colors only (no layout jump)
- [x] Switch labels: color only (no bold toggle); description also darker when on
- [x] Delete group (and destructive confirmations) in red, new `--color-danger` token
- [x] Titles: one treatment and one color everywhere (plain titles, sky wavy line under page titles, sky square before section titles); coral removed
- [x] Period: native select (custom chevron), periods 30 min, 1, 2, 3, 4, 6, 8, 12 h, 1 day, 1 week
- [x] Active days: summary in muted help style; "On other days..." sentence removed
- [x] Import / export buttons with download / upload icons (inline Lucide SVG, no icon library)
- [x] Export / import icons swapped (export = upload arrow, import = download arrow)
- [x] Form warnings only on non-pristine fields: a field shows its warnings once changed and left; a submit makes every field non-pristine. Editing an existing group: every field starts non-pristine (warnings visible at once). Warnings still never block saving, but the submit that reveals hidden warnings stops there (focus on the first one), the next submit saves
- [x] Popup with no group: one muted sentence pointing to Settings, no "Create a group" button
- [x] Sites textarea: comment lines in grey, progressive enhancement through `OpaqueRange` (`textarea.createValueRange()` + Custom Highlight API). Chromium only for now (WHATWG stage 2, no Mozilla / WebKit position yet): Firefox keeps an uncolored textarea. Re-check Firefox support later

### Pending actions for you (could not be done in my session)

- [ ] `web-ext lint` on the Firefox build: `npx web-ext lint -s .output/firefox-mv3`
- [ ] Firefox manual checklist (`specs/technical/08-testing.md`), especially on Android: popup current page (the active-tab lookup may return the popup itself), export / import
- [ ] Review the screenshots of every screen (`SCREENSHOTS_DIR=<dir> npx playwright test screenshots` after `npm run build`)
- [ ] Validate the "Decisions taken alone" below (the stats-related ones are moot now)
- [ ] Illustrations (flat, outlined, in the palette):
  - [ ] Logo and favicon / extension icon (16, 32, 48, 96, 128 px in `public/icon/`)
  - [ ] "Everything is fine" illustration (e.g. popup / settings empty or all-good state)
  - [ ] "Blocked" illustration (blocking screen)
  - Note: specs say "no decorative illustrations" (`specs/ui/00-design-principles.md` rule 10): update the rule when adding them
- [ ] Delete this file before release

## Decisions taken alone (to validate)

1. **i18n**: `@wxt-dev/i18n` with `locales/en.yml` / `fr.yml`, flat keys prefixed by area (`popup_`, `options_`...). Everything goes through `t()` (`utils/i18n.ts`), a thin wrapper over the typed `i18n.t`: an unknown key is a compile error.
2. **Firefox id and versions**: `gecko.id = you-have-been-stopped@extension`, `strict_min_version` 140 (desktop) and 142 (Android), the first versions supporting `data_collection_permissions`.
3. **New message `restartStats`**: the statistics page asks the background to restart stats, so the background stays the only writer of `usage` and `stats`.
4. **Popup → settings deep link**: `options.html#new?site=<host>` opens the new-group form pre-filled.
5. **Site patterns, small deviations from LeechBlock**: lines left empty after cleanup (`+` alone, `https://`) and `+FILE` / `++x` are invalid (LeechBlock would match every site); non-ASCII encoded per character (LeechBlock throws on emoji); all trailing slashes stripped; `noSites` warning also when the list only has `+exceptions`; "N lines are ignored" split into singular / plural messages.
6. **Popup / stats details**: "not today" shown instead of a time on inactive days (popup and stats); host shown and added without leading `www.`; with no group yet, an untracked page only shows its host and a sentence points to the Settings button (no creation button in the popup, review 3); the missing-access banner in the popup opens the onboarding page; stats averages = total / calendar days since start (min 1), per week = total / max(1, days / 7).
7. **Options details**: the edit form replaces the whole page (General and Data hidden while editing); list shows "Off", "Not active today", "+m:ss extra" or "m:ss left"; import rejects the whole file on any wrong type, regenerates missing / duplicate ids, rejects newer versions; bypass durations from 1 s to 24 h, the last one cannot be removed.
8. **Content script details**: styles injected inline in the shadow roots (`cssInjectionMode: 'manual'`) to avoid a content flash and keep the CSS out of web-accessible resources; chips on the blocking screen only for expired groups; after a bypass click, the "+30 s granted" confirmation stays 800 ms before the page unblocks. Known limits: media inside iframes or detached (`new Audio()`) is not paused; elements in the browser top layer (site modal dialogs, popovers) can appear above the overlay.
9. **Tracking engine details**: a 5 s interval is credited to the groups the tab was on at its start (SPA navigation); a blocked page credits no group at all, even a non-expired group of a multi-group page ("time on a blocked page does not count"); after a reset only time inside the new period counts; groups on an inactive day do not drive the timer; stats entries are created when the group is created ("Since" = creation); `bypassSeconds` = extra time actually consumed; host-access check on Firefox only (Chrome always grants it).
10. Template leftovers removed (`HelloWorld.vue`, `vue.svg`, `wxt.svg`); package renamed `you-have-been-stopped`.

## Your answers (applied)

1. **DST and periods**: keep the simple LeechBlock behaviour (offset at the current time). Documented in the spec.
2. **Settings group list**: time left. Feature spec updated. (Review 3: time left removed from the settings list, kept in the popup.)
3. **Prefix matching**: a pattern without path now matches the whole host name (`example.com` no longer matches `example.community.org`); patterns with a path stay prefixes (`youtube.com/shorts` covers `/shorts/abc`). Tested, spec updated.

## Known limitations (documented in the specs)

- Chrome does not re-inject content scripts after an extension update: open tabs are neither tracked nor blocked until reloaded.
- Media in iframes or detached (`new Audio()`) is not paused; site elements in the browser top layer (modal dialogs, popovers) can show above the overlay.

## Questions for you

(none open)
