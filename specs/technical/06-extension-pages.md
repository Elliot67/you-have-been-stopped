# 06 - Extension pages

## Entrypoints

| Entrypoint    | Manifest                              | Notes                                      |
| ------------- | ------------------------------------- | ------------------------------------------ |
| `popup/`      | `action.default_popup`                | Fluid width (full page on Firefox Android) |
| `options/`    | `options_ui` with `open_in_tab: true` | Groups, global settings, import/export     |
| `onboarding/` | Unlisted page                         | Host permission request                    |
| `blocked/`    | Unlisted page                         | Separate page block mode                   |

All are Vue apps with `<meta name="viewport" content="width=device-width, initial-scale=1">`.

## Shared components and assets

- `components/MikeIllustration.vue`: Mike's poses (`watch`, `notice`, `sleep`) as `<img>`, decorative, fixed `size` or fluid; AVIF files in `assets/media/mike/` bundled by Vite.
- `components/AccessBanner.vue`: missing access banner (popup and settings), emits `open`; the popup opens `onboarding.html` in a new tab, the settings navigate their tab to it.
- Favicon: each `index.html` links `/icon/32.png` and `/icon/16.png` (from `public/icon/`).
- Onboarding: once access is granted, "Open settings" replaces the onboarding tab with `options.html` (`location.assign`).

## Data access

- Small composables wrapping storage items: `useGroups()`, `useSettings()`, `useUsage()`, each reading once and updating on `item.watch()`.
- Writes go straight to storage; the background reacts to `storage.onChanged`.
- Popup gets the current tab with `browser.tabs.query({ active: true, currentWindow: true })` and computes its state with the same pure utils (or asks `getState`).

## Options page

- Group edit form works on a local copy, saved explicitly; warnings from `getGroupWarnings()`, each under its field, plus a count summary above Save. Warnings appear only on non-pristine fields: once a field has been changed and left, or after a submit (which makes every field non-pristine). When editing an existing group, every field starts non-pristine, so its warnings show at once. They never block saving, but the submit that reveals hidden warnings does not save (focus moves to the first one); the next submit saves.
- Delete / restart / import confirmations are inline (no `confirm()`).

## Import / export

- Export: build JSON, create a `Blob`, trigger download through an `<a download>` with an object URL (`browser.downloads` does not exist on Firefox Android).
- Import: `<input type="file" accept="application/json">`, parse, validate, preview counts, confirm, write.

## i18n

- `@wxt-dev/i18n` module, messages in `locales/en.yml` (reference) and `locales/fr.yml` (machine-translated at first).
- Flat keys prefixed by area (`common_`, `validation_`, `content_`, `popup_`, `options_`, `onboarding_`; a few shared keys have no prefix), `$1`, `$2`... for substitutions. `tests/locales.test.ts` checks both files have the same keys and substitutions.
- Every UI string goes through `t()` (`utils/i18n.ts`, a thin wrapper over the typed `i18n.t` from `#i18n`), including content script UI.
- Durations and times formatted with `Intl` (`Intl.DateTimeFormat` for reset times, custom `m:ss` for timers).
