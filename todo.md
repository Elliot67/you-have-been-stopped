# TODO (temporary, delete before release)

Legend: `[ ]` todo, `[~]` in progress, `[x]` done.

## Before release

- [ ] `web-ext lint` on the Firefox build: `npx web-ext lint -s .output/firefox-mv3`
- [ ] Firefox manual checklist (`specs/technical/08-testing.md`), especially on Android: popup current page (the active-tab lookup may return the popup itself), export / import
- [ ] Firefox: check Mike on the blocking screen of a site with a strict CSP (`img-src 'self'`); hidden if refused
- [ ] Firefox: check the "Separate page" block mode (redirect to the extension page, bypass, back to the site)
- [ ] Chrome: restrict site access to "On click" in `chrome://extensions`, then "Grant access" on the onboarding page: Chrome should ask and restore access to all sites (native prompt, not testable in E2E)
- [ ] Re-check Firefox support of `OpaqueRange` (comment lines in grey in the sites textarea, Chromium only for now)
- [ ] Delete this file before release

## Store

- [x] Store images in `store/` (screenshots 1280 x 800, small promo tile 440 x 280, marquee 1400 x 560)
- [ ] Screenshot 4: rename "Pop-in" to "Blocking screen" (name used in the app)
- [ ] Short and long descriptions, Chrome privacy tab (single purpose, permission justifications, no data collected)
