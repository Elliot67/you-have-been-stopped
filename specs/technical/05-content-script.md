# 05 - Content script

## Registration

- `matches: ['<all_urls>']`, `runAt: 'document_start'`, top frame only (`allFrames: false`).
- Exits immediately for non-http(s) pages.
- Sends `getState` on start. Not tracked → listens for `stateChanged` and URL changes only, no heartbeat, no UI.

## In-page UI

- Built with Vue and WXT `createShadowRootUi` (`wxt/utils/content-script-ui/shadow-root`), `isolateEvents: true`, styles injected in the shadow root.
- All sizes in `px` inside the shadow root (the site's root font-size must not leak in). The site's viewport meta is never touched.
- Two independent UIs: timer and overlay.

## Overlay (block mode `overlay`)

Mounted when `expired && blockMode === 'overlay'`, as early as `document.documentElement` exists (avoid content flash).

- Host: `position: fixed; inset: 0; z-index: 2147483647`.
- Input lock: focus trapped in the dialog; `keydown`/`keyup`/`keypress` stopped on `window` capture phase unless the target is inside the overlay; `touchmove` and `wheel` prevented.
- Scroll lock: save inline `overflow` of `html` and `body`, set `hidden`, restore on unmount.
- Media: on mount pause every `HTMLMediaElement`; while mounted, a capture-phase `play` listener on `document` pauses any media that starts.
- Fullscreen: `document.exitFullscreen()` if `document.fullscreenElement`.
- Resilience: `MutationObserver` on `document.documentElement` re-appends the host if removed. Not meant to resist DevTools.
- Bypass wait: 5 s countdown driven by `setInterval`, paused while `document.hidden`, reset each time the overlay is mounted.
- Button → `grantBypass` with `expiredGroupIds`.
- "Close tab" → `closeTab`. "Settings" → `openOptions` message, the background calls `browser.runtime.openOptionsPage()` (not available to content scripts).
- Accessibility: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.

## Grayscale (block mode `grayscale`)

Same as LeechBlock `applyFilter()`:

- Save `document.documentElement.style.filter`, set `grayscale(100%)`, restore on unblock.
- `MutationObserver` on the `style` attribute of `<html>` re-applies it if the site overwrites it.

## Timer

- Shown when `tracked && showTimer && !(overlay shown)`, hidden when `document.fullscreenElement`.
- Host: `position: fixed`, corner from `timerCorner`, 8 px + `env(safe-area-inset-*)`, `z-index: 2147483646`.
- Local interpolation with `setInterval(1000)` from the last `PageState` when `counting`.
- State: normal / warning (`remaining < WARN_SECONDS`, constant = 60) / paused (`!counting`) / bypass / expired.
- Collapsed state kept in memory only.
