# 07 - Platforms, manifest and permissions

## Manifest V3 everywhere

- `manifestVersion: 3` in `wxt.config.ts` (WXT defaults Firefox to MV2).
- WXT emits `background.service_worker` for Chrome and `background.scripts` (event page) for Firefox.

## Manifest content (via `wxt.config.ts` `manifest`)

- `name`: "You Have Been Stopped", localized description.
- `permissions`: `storage`, `tabs`.
- Icons: `icons` 16, 32, 48, 96, 128 (auto-detected by WXT from `public/icon/<size>.png`) and `action.default_icon` 16, 32 declared explicitly (toolbar). All are Mike's head, resized from a 1024 × 1024 PNG master (not kept in the repository). Extension pages use `icon/32.png` and `icon/16.png` as favicon (`<link rel="icon">` in each `index.html`).
- Host access: `<all_urls>` through the content script `matches` and `host_permissions` (all browsers, so it can be requested again once withheld).
- `incognito`: `spanning` (default).
- Firefox `browser_specific_settings`:
  - `gecko.id`: fixed id (to define)
  - `gecko.strict_min_version`: lowest version supporting everything used (to set during implementation)
  - `gecko.data_collection_permissions.required: ["none"]` (required by AMO for new extensions, as in LeechBlock's manifest)
  - `gecko_android.strict_min_version` so it is installable on Android
- Not requested: `webRequest`, `declarativeNetRequest`, `scripting`, `idle`, `alarms`, `downloads`, `history`.

## Why `<all_urls>` and not per-site permissions

Per-site optional permissions + dynamic content scripts were considered and rejected: LeechBlock wildcards cannot all be expressed as match patterns, every site addition would trigger a permission prompt, and group patterns and granted origins would need to stay in sync.

## Host permission (Firefox, Chrome site access)

- Firefox MV3 host permissions can be withheld or revoked by the user. On Chrome they are granted at install, but the user can restrict the extension's site access in `chrome://extensions` ("On click", "On specific sites"): `permissions.contains` then returns false and `permissions.onRemoved` fires.
- Background checks `browser.permissions.contains({ origins: ['<all_urls>'] })` on `runtime.onInstalled`, on startup and on `permissions.onRemoved` / `onAdded`, on every browser.
- Missing → open `onboarding.html` (button calls `permissions.request`, needs a user gesture) and store a flag so popup/options show a warning banner (`AccessBanner.vue`). The banner never requests the permission: the popup opens the onboarding in a new tab, the settings navigate their tab to it. `permissions.request` is only called from the onboarding page.

## API differences to guard

| API                                 | Chrome   | Firefox  | Firefox Android | Handling                                                      |
| ----------------------------------- | -------- | -------- | --------------- | ------------------------------------------------------------- |
| `windows`, `windows.onFocusChanged` | yes      | yes      | **no**          | `if (browser.windows)`; Android uses `hasFocus` from the page |
| `downloads`                         | yes      | yes      | **no**          | Not used, `<a download>` instead                              |
| `runtime.openOptionsPage`           | yes      | yes      | yes             | Called from background on `openOptions` message               |
| `action` popup                      | dropdown | dropdown | full page       | Fluid layout                                                  |
| `idle`, `menus`                     |          |          | **no**          | Not used                                                      |

## Responsive requirements (technical side)

- Extension pages: fluid, usable from 320 px, no hover-only interactions.
- In-page UI: `px` units inside the shadow root, `env(safe-area-inset-*)`, `100dvh` with `100vh` fallback.
