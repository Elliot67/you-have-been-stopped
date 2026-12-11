# 05 - Content script

## Registration

- `matches: ['<all_urls>']`, `runAt: 'document_start'`, top frame only (`allFrames: false`).
- Exits immediately for non-http(s) pages.
- Sends `getState` on start, retried with backoff (0.5 s to 30 s) until a first state arrives (background still starting, e.g. Firefox session restore). Not tracked → listens for `stateChanged` and URL changes only, no heartbeat, no UI.

## In-page UI

- Built with Vue and WXT `createShadowRootUi` (`wxt/utils/content-script-ui/shadow-root`), open shadow roots, host tags `yhbs-overlay` and `yhbs-timer`. `cssInjectionMode: 'manual'`: `tokens.css` and the component CSS are imported `?inline` and injected in each shadow root, so nothing is fetched before mounting (no content flash) and no CSS is web-accessible.
- All sizes in `px` inside the shadow root (the site's root font-size must not leak in). The site's viewport meta is never touched.
- Two independent UIs: timer and overlay.

## Overlay (block mode `overlay`)

Mounted when `expired && blockMode === 'overlay'`, as early as `document.documentElement` exists (avoid content flash).

- Host: `position: fixed; inset: 0; z-index: 2147483647`.
- Input lock: focus trapped in the dialog; `keydown`/`keyup`/`keypress` stopped on `window` capture phase unless the target is inside the overlay; `touchmove` and `wheel` prevented.
- Scroll lock: save inline `overflow` of `html` and `body`, set `hidden`, restore on unmount. The scroll position is saved before the lock and put back after it (`behavior: 'instant'`): with `html, body { height: 100% }` the lock clips the document to the screen and the browser sends the page back to the top.
- Media: on mount pause every `HTMLMediaElement`, including inside open shadow roots; while mounted, a capture-phase `play` listener on `document` pauses any media that starts, and a sweep every second catches players inside shadow roots (`play` does not cross them).
- Fullscreen: `document.exitFullscreen()` if `document.fullscreenElement`.
- Mike: `mike-stop.avif` imported `?inline` (data URL in the content script, about 32 KB), so no web-accessible resource is exposed to sites. Chrome loads it even under a strict page CSP (`img-src 'self'`); if a browser refuses it, the `error` event removes the image (never a broken image).
- Resilience: `MutationObserver` on `document.documentElement` re-appends the host if removed. Not meant to resist DevTools.
- Bypass wait: 5 s of visible time, reset each time the overlay is mounted. `createVisibleWait` (timestamps on `visibilitychange` and one timeout, no polling) enables the buttons. The bar is a CSS `@keyframes` animation of `transform` (compositor, no script update while it runs), paused while `document.hidden` and started again at the visible time already spent (negative `animation-delay`) when the page is back in view.
- Button → `grantBypass` with `expiredGroupIds`. On success the overlay is removed as soon as the background answers (no confirmation delay).
- "Close tab" → `closeTab`. "Settings" → `openOptions` message, the background calls `browser.runtime.openOptionsPage()` (not available to content scripts).
- Accessibility: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.

## Grayscale (block mode `grayscale`)

Same as LeechBlock `applyFilter()`:

- Save `document.documentElement.style.filter`, set `grayscale(100%)`, restore on unblock.
- `MutationObserver` on the `style` attribute of `<html>` re-applies it if the site overwrites it.

## Separate page (block mode `page`)

- When `expired && blockMode === 'page'`, the content script sends `showBlockedPage { url: location.href }` once per page. The background calls `tabs.update(tabId, { url: blocked.html?url=<address> })`, so `blocked.html` is not a web-accessible resource.
- `entrypoints/blocked/`: Vue page. It reads the address with `parseBlockedTarget()` (`utils/blocked-page.ts`, http(s) only) and asks `peekState { url }` on load, every 5 s and when it becomes visible. `peekState` computes the state without counting nor tab bookkeeping, like the popup.
- When the state is no longer `expired` with `blockMode === 'page'`, the page does `location.replace(address)`.
- Bypass: same 5 s of visible time, then `grantBypass` with `expiredGroupIds` and `location.replace(address)`.
- No overlay, no grayscale and no timer on the site while the tab goes to the separate page.

## Timer

- Shown when `tracked && showTimer && !(overlay shown)`, hidden when `document.fullscreenElement`.
- Host: `position: fixed`, corner from `timerCorner`, 4 px + `env(safe-area-inset-*)`, `z-index: 2147483646`.
- Local interpolation with `setInterval(1000)` from the last `PageState` when `counting`.
- State: normal / warning (`remaining < WARN_SECONDS`, constant = 60) / paused (`!counting`) / bypass / expired.
- Collapsed state kept in memory only. No tooltip: only the time (or the collapsed dot) is shown.

## Known limitations

- Media inside iframes or not attached to the document (`new Audio()`) is not paused.
- Chrome does not re-inject content scripts into open tabs after an extension update or reload: those tabs are neither tracked nor blocked until reloaded.
- Elements the site puts in the browser top layer (modal `<dialog>`, popovers) can appear above the overlay.
