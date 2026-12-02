# You Have Been Stopped

Chrome + Firefox (desktop and Android) MV3 extension (WXT + Vue 3 + TypeScript) limiting time per group of websites, blocking in place (overlay or grayscale) with self-bypass. A much simpler alternative to [LeechBlock NG](https://github.com/proginosko/LeechBlockNG), which is the technical reference.

## Specs

Specs live in [`specs/`](./specs), in English, split in three folders. Read the relevant files before implementing anything.

### Features (`specs/features/`): what the app does, no implementation details

| File                                                            | Topic                                                                  |
| --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [00-overview.md](./specs/features/00-overview.md)               | Vision, principles, scope, glossary                                    |
| [01-site-groups.md](./specs/features/01-site-groups.md)         | Groups, site syntax, periods, active days, questionable configurations |
| [02-time-tracking.md](./specs/features/02-time-tracking.md)     | What counts as time spent, reset                                       |
| [03-blocking.md](./specs/features/03-blocking.md)               | Blocking screen and black and white mode                               |
| [04-bypass.md](./specs/features/04-bypass.md)                   | Extra time after a 5 s forced wait                                     |
| [05-countdown-timer.md](./specs/features/05-countdown-timer.md) | Remaining time shown on the page                                       |
| [06-popup.md](./specs/features/06-popup.md)                     | Toolbar popup                                                          |
| [07-settings.md](./specs/features/07-settings.md)               | Settings page, first launch, import/export, languages                  |
| [09-platforms.md](./specs/features/09-platforms.md)             | Supported browsers, mobile, site access, privacy                       |

### Technical (`specs/technical/`): how it is built

| File                                                                         | Topic                                                                |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [00-stack-and-conventions.md](./specs/technical/00-stack-and-conventions.md) | Stack, LeechBlock mapping, project layout, conventions               |
| [01-architecture.md](./specs/technical/01-architecture.md)                   | Components, background lifecycle, messages, `PageState`              |
| [02-data-model-storage.md](./specs/technical/02-data-model-storage.md)       | Types, storage items, validation, import/export format               |
| [03-matching-and-periods.md](./specs/technical/03-matching-and-periods.md)   | Pattern compilation and period computation (LeechBlock ports)        |
| [04-tracking-engine.md](./specs/technical/04-tracking-engine.md)             | Heartbeats, accounting, bypass, settings changes                     |
| [05-content-script.md](./specs/technical/05-content-script.md)               | Overlay, grayscale, timer injection                                  |
| [06-extension-pages.md](./specs/technical/06-extension-pages.md)             | Popup, options, onboarding, i18n                                     |
| [07-platforms-permissions.md](./specs/technical/07-platforms-permissions.md) | Manifest, permissions, Firefox / Android differences                 |
| [08-testing.md](./specs/technical/08-testing.md)                             | Vitest unit tests, Playwright E2E (Chrome), Firefox manual checklist |
| [09-build-and-release.md](./specs/technical/09-build-and-release.md)         | Scripts, Android dev, release steps                                  |

### UI (`specs/ui/`): how it looks

| File                                                          | Topic                                                                |
| ------------------------------------------------------------- | -------------------------------------------------------------------- |
| [00-design-principles.md](./specs/ui/00-design-principles.md) | Calm neo-brutalism, rules, themes                                    |
| [01-design-tokens.md](./specs/ui/01-design-tokens.md)         | Black and white + yellow accent (light/dark), type, spacing, shadows |
| [02-components.md](./specs/ui/02-components.md)               | Buttons, inputs, cards, progress bars, banners...                    |
| [03-in-page-ui.md](./specs/ui/03-in-page-ui.md)               | Blocking screen and timer visuals                                    |
| [04-extension-pages.md](./specs/ui/04-extension-pages.md)     | Popup, settings, onboarding layouts                                  |

## Framework docs

- WXT documentation for LLMs: https://wxt.dev/llms.txt (fetch it when unsure about a WXT API).

## Conventions

- Specs, code and comments in English.
- WXT auto-imports are disabled (`imports: false` in `wxt.config.ts`): import every WXT/Vue API explicitly.
- Styling: plain CSS with the design tokens from `specs/ui/01-design-tokens.md`, no CSS framework.
- Formatting: Prettier (`.prettierrc` must not be modified). No linter.
- Tests: unit (Vitest) and E2E (Playwright, Chrome) only, no component tests.

## Commands

- `npm run compile`: type check. `npm run format` / `npm run format:check`: Prettier.
- `npm run test`: unit tests (Vitest). `npm run test:e2e`: build + E2E (Playwright, Chromium).
- `test` runs inside the Claude Code sandbox (`allowLocalBinding` in `.claude/settings.json`). `test:e2e` launches Chromium, which the sandbox blocks: run it outside the sandbox.
- Before considering a feature done: `compile`, `format:check`, `test` and `test:e2e` all pass.
