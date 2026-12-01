# 00 - Design principles

## Style: calm, black and white neo-brutalism

Flat, honest, structured interfaces with visible construction (thick outlines, hard shadows), kept **clean and quiet**: black and white, few elements, lots of breathing room, and a **single yellow accent** used sparingly. Playful in shape, sober in color.

## Rules

1. **Black and white first.** Everything is built with neutrals (white, black, greys). Color is never used to decorate or to identify things (groups have no color).
2. **One accent: yellow.** Reserved for exactly three uses: the main action of a screen, the highlight of the blocking screen title, and the "almost out of time" state (timer, progress bar, warnings). Nothing else is yellow.
3. **No other semantic colors.** No red, green, blue... States are expressed with fill (white / grey / black inverted), border style (solid / dashed) and text.
4. **Outlines everywhere.** Interactive elements and containers have a solid 2 px border in the ink color.
5. **Hard shadows only.** Offset shadows with no blur (`2px 2px 0`), never soft shadows. No gradients, no blur, no transparency.
6. **Rounded.** Soft radius on controls and cards, full pills for chips, timer and progress bars.
7. **System fonts.** System sans-serif with strong weight contrast, monospace tabular digits for every time value. No web font.
8. **Physical feedback.** Buttons move with their shadow: lift on hover, press down on click.
9. **Minimal.** One primary (yellow) action per screen at most. No decorative illustrations, no icons without purpose.
10. **Same language everywhere.** Popup, settings, statistics, blocking screen and timer share the same tokens and components.
11. **Two themes.** Light and dark, following the system preference (`prefers-color-scheme`). No manual switch. Dark mode is not glaring: light grey outlines, dark grey shadows, slightly toned-down yellow.
12. **Accessible.** WCAG AA contrast for text, visible focus ring, hit areas >= 44 px on touch, `prefers-reduced-motion` respected.

## Files

| File                                             | Content                                                      |
| ------------------------------------------------ | ------------------------------------------------------------ |
| [01-design-tokens.md](./01-design-tokens.md)     | Colors (light/dark), type, spacing, borders, shadows, motion |
| [02-components.md](./02-components.md)           | Buttons, inputs, switches, cards, chips, progress bars...    |
| [03-in-page-ui.md](./03-in-page-ui.md)           | Blocking screen and countdown timer                          |
| [04-extension-pages.md](./04-extension-pages.md) | Popup, settings, statistics, onboarding layouts              |
