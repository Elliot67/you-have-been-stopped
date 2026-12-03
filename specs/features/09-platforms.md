# 09 - Supported platforms

## Browsers

| Browser                                             | Support |
| --------------------------------------------------- | ------- |
| Chrome desktop (and Chromium-based: Edge, Brave...) | Full    |
| Firefox desktop                                     | Full    |
| Firefox for Android                                 | Full    |

Every feature behaves the same on all three. The only visible differences are imposed by the browser:

- Firefox for Android: the popup opens as a full page from the extensions menu; "focused window" means "browser in the foreground".
- Firefox, and Chrome when the user restricts site access: the user may have to grant access to websites (see below).

## Mobile

Every screen (blocking screen, timer, popup, settings) must be comfortable on a phone in portrait:

- Usable from 320 px wide, no horizontal scrolling.
- Large enough touch targets, nothing reachable only by hovering.
- Respects notches and rounded corners.

## Access to websites

The extension needs access to all websites, because any site can be added to a group at any time.

- Chrome grants it at install, but the user can later restrict the extension's site access ("on click", "on specific sites").
- Firefox may not grant it, or the user may remove it later.
- Whenever access is missing, the extension shows a page (the onboarding, with Mike) explaining why it is needed, with a "Grant access" button, and the popup and the settings show a warning until access is granted. Their button leads to that page: access is only ever requested from it.

## Privacy

No data collection: everything stays on the device. Declared as such on both extension stores.
