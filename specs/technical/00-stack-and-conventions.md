# 00 - Stack and conventions

## Stack

| Concern             | Choice                                                                |
| ------------------- | --------------------------------------------------------------------- |
| Extension framework | [WXT](https://wxt.dev) 0.21 (docs for LLMs: https://wxt.dev/llms.txt) |
| Manifest            | V3 for every browser                                                  |
| Language            | TypeScript (strict), type-checked with `vue-tsc`                      |
| UI                  | Vue 3 SFCs (extension pages and in-page UI)                           |
| Styling             | Plain CSS + CSS custom properties, see [ui/](../ui/)                  |
| Messaging           | `@webext-core/messaging`                                              |
| Storage             | WXT `storage` (`wxt/utils/storage`)                                   |
| i18n                | `@wxt-dev/i18n`                                                       |
| Unit tests          | Vitest + `WxtVitest()`                                                |
| E2E tests           | Playwright (Chrome)                                                   |
| Formatting          | Prettier (config in `.prettierrc`, not to be modified)                |
| Linting             | None: TypeScript is the safety net                                    |

## Technical reference: LeechBlock NG

[LeechBlock NG](https://github.com/proginosko/LeechBlockNG) is the reference for the technical behaviour. When something is not specified, look at how LeechBlock does it.

| LeechBlock                                               | Here                    | Spec                               |
| -------------------------------------------------------- | ----------------------- | ---------------------------------- |
| Block set                                                | Group                   | [02](./02-data-model-storage.md)   |
| `getRegExpSites()` / `patternToRegExp()` (`common.js`)   | Ported, reduced syntax  | [03](./03-matching-and-periods.md) |
| `getTimePeriodStart()` (`common.js`)                     | Ported, offset always 0 | [03](./03-matching-and-periods.md) |
| `timedata` positional array                              | Typed `GroupUsage`      | [02](./02-data-model-storage.md)   |
| `processTabs()` / `clockPageTime()` / `updateTimeData()` | Heartbeat accounting    | [04](./04-tracking-engine.md)      |
| `countFocus` on, `allFocused` off, `useDocFocus` on      | Hardcoded rule          | [04](./04-tracking-engine.md)      |
| `applyFilter()` (`content.js`)                           | Grayscale mode          | [05](./05-content-script.md)       |
| `updateTimer()` (`content.js`)                           | Countdown widget        | [05](./05-content-script.md)       |
| Temporary override                                       | Bypass                  | [04](./04-tracking-engine.md)      |
| Redirect to `blocked.html`                               | Separate page mode only | [05](./05-content-script.md)       |

## Project layout

```
entrypoints/
  background/index.ts        # tracking engine, single source of truth
  content/index.ts           # tracked page logic, mounts in-page UI
  content/*.vue              # overlay, timer
  popup/                     # index.html, main.ts, App.vue
  options/                   # settings page
  onboarding/                # "grant access" page
  blocked/                   # separate page block mode
components/                  # Vue components shared by extension pages
utils/                       # pure, unit-tested logic
  patterns.ts                # pattern compilation and matching
  periods.ts                 # period start / end
  accounting.ts              # usage accounting, bypass consumption
  validation.ts              # group warnings
  format.ts                  # durations, times
  messaging.ts               # ProtocolMap
  storage.ts                 # storage items, migrations
  types.ts                   # Group, Settings, GroupUsage, PageState
assets/styles/               # design tokens and base CSS, see ui/
assets/media/mike/           # Mike illustrations (AVIF), see ui/02-components.md
public/icon/                 # extension icons and favicon (PNG, 16 to 128 px)
store/                       # logo master (logo.png) and store listing images (PNG), not shipped
locales/                     # en.yml, fr.yml (flat keys prefixed by area)
tests/e2e/                   # Playwright specs, fixtures, static test pages
```

Unit tests live next to their module (`utils/patterns.test.ts`).

## Conventions

- Code, comments, specs and commits in English.
- WXT auto-imports are **disabled** (`imports: false` in `wxt.config.ts`): import every API explicitly (`wxt/browser`, `wxt/utils/define-background`, `wxt/utils/define-content-script`, `wxt/utils/storage`, `wxt/utils/content-script-ui/shadow-root`, `vue`...).
- `utils/` modules are pure (no `browser` access) whenever possible, so they can be unit-tested without mocks. `browser` access lives in entrypoints and in `utils/storage.ts`.
- No `alert` / `confirm` / `prompt`: confirmations happen inside the page.
- Run `prettier --write` before committing.
