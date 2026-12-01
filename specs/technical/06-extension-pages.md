# 06 - Extension pages

## Entrypoints

| Entrypoint    | Manifest                              | Notes                                                                                                |
| ------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `popup/`      | `action.default_popup`                | Fluid width (full page on Firefox Android)                                                           |
| `options/`    | `options_ui` with `open_in_tab: true` | Groups, global settings, import/export                                                               |
| `stats/`      | Unlisted page                         | Opened from popup/options with `browser.tabs.create({ url: browser.runtime.getURL('/stats.html') })` |
| `onboarding/` | Unlisted page                         | Firefox host permission request                                                                      |

All are Vue apps with `<meta name="viewport" content="width=device-width, initial-scale=1">`.

## Data access

- Small composables wrapping storage items: `useGroups()`, `useSettings()`, `useUsage()`, `useStats()`, each reading once and updating on `item.watch()`.
- Writes go straight to storage; the background reacts to `storage.onChanged`.
- Popup gets the current tab with `browser.tabs.query({ active: true, currentWindow: true })` and computes its state with the same pure utils (or asks `getState`).

## Options page

- Group edit form works on a local copy, saved explicitly; warnings from `getGroupWarnings()` shown live.
- Delete / restart / import confirmations are inline (no `confirm()`).

## Import / export

- Export: build JSON, create a `Blob`, trigger download through an `<a download>` with an object URL (`browser.downloads` does not exist on Firefox Android).
- Import: `<input type="file" accept="application/json">`, parse, validate, preview counts, confirm, write.

## i18n

- `@wxt-dev/i18n` module, messages in `locales/en.yml` (reference) and `locales/fr.yml` (machine-translated at first).
- Every UI string goes through `i18n.t()`, including content script UI.
- Durations and times formatted with `Intl` (`Intl.DateTimeFormat` for reset times, custom `m:ss` for timers).
