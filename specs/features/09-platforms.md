# 09 - Supported platforms

## Browsers

| Browser                                             | Support |
| --------------------------------------------------- | ------- |
| Chrome desktop (and Chromium-based: Edge, Brave...) | Full    |
| Firefox desktop                                     | Full    |
| Firefox for Android                                 | Full    |

Every feature behaves the same on all three. The only visible differences are imposed by the browser:

- Firefox for Android: the popup opens as a full page from the extensions menu; "focused window" means "browser in the foreground".
- Firefox: the user may have to grant access to websites (see below).

## Mobile

Every screen (blocking screen, timer, popup, settings, statistics) must be comfortable on a phone in portrait:

- Usable from 320 px wide, no horizontal scrolling.
- Large enough touch targets, nothing reachable only by hovering.
- Respects notches and rounded corners.

## Access to websites

The extension needs access to all websites, because any site can be added to a group at any time.

- Chrome grants it at install.
- Firefox may not, or the user may remove it later. In that case the extension shows a page explaining why it is needed, with a "Grant access" button, and the popup shows a warning until access is granted.

## Privacy

No data collection: everything stays on the device. Declared as such on both extension stores.
