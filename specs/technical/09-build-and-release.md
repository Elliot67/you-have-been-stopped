# 09 - Build and release

## Requirements

- Node version from `.nvmrc`, npm.
- `npm install` runs `wxt prepare` (postinstall).

## Scripts

| Script          | Command                        | Purpose                        |
| --------------- | ------------------------------ | ------------------------------ |
| `dev`           | `wxt`                          | Dev mode, Chrome, hot reload   |
| `dev:firefox`   | `wxt -b firefox`               | Dev mode, Firefox desktop      |
| `build`         | `wxt build`                    | `.output/chrome-mv3/`          |
| `build:firefox` | `wxt build -b firefox`         | `.output/firefox-mv3/`         |
| `zip`           | `wxt zip`                      | Chrome Web Store archive       |
| `zip:firefox`   | `wxt zip -b firefox`           | AMO archive + sources zip      |
| `compile`       | `vue-tsc --noEmit`             | Type check                     |
| `format`        | `prettier --write .`           | Format (to add)                |
| `format:check`  | `prettier --check .`           | Format check (to add)          |
| `release`       | `node scripts/release.ts`      | Bump, commit and tag a release |
| `test`          | `vitest run`                   | Unit tests (to add)            |
| `test:e2e`      | `wxt build && playwright test` | E2E on Chrome (to add)         |

## Firefox for Android during development

`wxt` dev mode does not target Android. Build for Firefox, then `web-ext run -t firefox-android --android-device <id> -s .output/firefox-mv3` with the device connected over ADB (USB debugging on, Firefox Nightly or Beta recommended).

## Release

A release is a `v<x.y.z>` tag on `main`. Pushing the tag starts the `Release` workflow (`.github/workflows/release.yml`), which publishes a GitHub release with the Chrome and Firefox zips. Publishing to the stores stays manual.

### 1. Check

On an up-to-date `main` with a clean working tree:

```sh
git switch main && git pull
npm run compile && npm run format:check && npm run test && npm run test:e2e
```

Then do the Firefox (and Chrome site access) manual checks ([08](./08-testing.md)).

### 2. Bump the version and tag

```sh
npm run release -- 1.2.0   # or: patch | minor | major
```

`scripts/release.ts` (Node built-ins only):

1. Stops if the branch is not `main`, the working tree is not clean, `main` is not up to date with `origin/main`, the tag already exists, or the new version is not greater than the current one.
2. Runs `compile`, `format:check` and `test`.
3. Sets the version in `package.json` and `package-lock.json` (WXT copies it to the manifest), commits `chore: release v1.2.0` and creates the annotated tag `v1.2.0`.
4. Asks before it pushes `main` and the tag (`git push --follow-tags origin main`). If you answer no, it prints the commands to push later or to cancel.

Never create the tag by hand: the tag and `package.json` must have the same version.

### 3. Let the workflow run

In the GitHub "Actions" tab, the `Release` workflow:

1. Stops if the tag is not on `main`, or if it does not match the `package.json` version.
2. Runs `npm ci`, `compile`, `format:check` and `test` (E2E tests do not run in CI).
3. Builds the archives with `npm run zip` and `npm run zip:firefox` (`wxt zip` builds first).
4. Creates the GitHub release with `you-have-been-stopped-<version>-chrome.zip` and `-firefox.zip`, and notes generated from the commits.

If the workflow fails, fix the problem on `main`, then move the tag to the fixed commit and push it again:

```sh
gh release delete v1.2.0 --yes   # only if the release was created
git tag -f v1.2.0 && git push -f origin v1.2.0
```

### 4. Publish to the stores

1. Download the two zips from the GitHub release. For AMO, also make the sources zip locally with `npm run zip:firefox` (`.output/you-have-been-stopped-<version>-sources.zip`).
2. Chrome Web Store: upload the Chrome zip.
3. addons.mozilla.org: upload the Firefox zip and the sources zip. Mozilla signs the extension: there is nothing to sign yourself.
4. Privacy declaration on both stores: no data collected.

Store images live in `store/` (PNG or JPEG):

| Image            | Size                                  | Store                  | File                                    |
| ---------------- | ------------------------------------- | ---------------------- | --------------------------------------- |
| Store icon       | 128 × 128 (96 px logo, 16 px padding) | Chrome                 | `chrome-icon-128.png`                   |
| Screenshots      | 1280 × 800, 1 to 5                    | Chrome and AMO (16:10) | `screenshot-*.jpg` (`2x/` for AMO only) |
| Small promo tile | 440 × 280                             | Chrome (required)      | `small-promo-tile-440x280.jpg`          |
| Marquee          | 1400 × 560                            | Chrome (optional)      | `marquee-promo-tile-1400x560.jpg`       |
| Icon             | From the manifest                     | AMO                    | Nothing to upload                       |

### Unsigned Firefox zip

The Firefox zip of the GitHub release is not signed. Firefox installs it only as a temporary add-on (`about:debugging`), or permanently on Developer Edition and Nightly with `xpinstall.signatures.required` set to `false`. The README tells users to install it from AMO.
