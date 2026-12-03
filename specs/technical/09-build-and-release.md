# 09 - Build and release

## Requirements

- Node version from `.nvmrc`, npm.
- `npm install` runs `wxt prepare` (postinstall).

## Scripts

| Script          | Command                        | Purpose                      |
| --------------- | ------------------------------ | ---------------------------- |
| `dev`           | `wxt`                          | Dev mode, Chrome, hot reload |
| `dev:firefox`   | `wxt -b firefox`               | Dev mode, Firefox desktop    |
| `build`         | `wxt build`                    | `.output/chrome-mv3/`        |
| `build:firefox` | `wxt build -b firefox`         | `.output/firefox-mv3/`       |
| `zip`           | `wxt zip`                      | Chrome Web Store archive     |
| `zip:firefox`   | `wxt zip -b firefox`           | AMO archive + sources zip    |
| `compile`       | `vue-tsc --noEmit`             | Type check                   |
| `format`        | `prettier --write .`           | Format (to add)              |
| `format:check`  | `prettier --check .`           | Format check (to add)        |
| `test`          | `vitest run`                   | Unit tests (to add)          |
| `test:e2e`      | `wxt build && playwright test` | E2E on Chrome (to add)       |

## Firefox for Android during development

`wxt` dev mode does not target Android. Build for Firefox, then `web-ext run -t firefox-android --android-device <id> -s .output/firefox-mv3` with the device connected over ADB (USB debugging on, Firefox Nightly or Beta recommended).

## Release

1. Bump `version` in `package.json` (WXT copies it to the manifest).
2. `npm run compile && npm run format:check && npm run test && npm run test:e2e`.
3. Firefox (and Chrome site access) manual checks ([08](./08-testing.md)).
4. `npm run zip` and `npm run zip:firefox`.
5. Upload manually to the Chrome Web Store and addons.mozilla.org (AMO also receives the sources zip). Privacy declaration: no data collected. Store images live in `store/` (PNG or JPEG):

| Image            | Size                                  | Store                  | Status                |
| ---------------- | ------------------------------------- | ---------------------- | --------------------- |
| Store icon       | 128 × 128 (96 px logo, 16 px padding) | Chrome                 | `chrome-icon-128.png` |
| Screenshots      | 1280 × 800, 1 to 5                    | Chrome and AMO (16:10) | To do                 |
| Small promo tile | 440 × 280                             | Chrome (required)      | To do                 |
| Marquee          | 1400 × 560                            | Chrome (optional)      | Optional              |
| Icon             | From the manifest                     | AMO                    | Nothing to upload     |

Publishing is not automated.
