# 00 - Design principles

## Style: calm, colorful neo-brutalism

Flat, honest, structured interfaces with visible construction (thick outlines, hard shadows), kept **clean**: a black and white base, few elements, lots of breathing room, and a **small palette of flat, cheerful colors** (yellow, orange, red, sky blue, green) used with purpose. Playful in shape and color, never noisy.

## Rules

1. **Black and white base.** Surfaces, text, outlines and controls are neutral (white, black, greys). Groups have no color.
2. **Yellow is for action.** The main action of a screen (primary button) and the blocking screen title highlight. Nothing else is yellow.
3. **Orange is for warnings.** The "almost out of time" state (timer, progress bar under 1 minute) and questionable configurations (warning indicator, highlight behind the label of a field with a warning, invalid site lines). Warning messages sit on a pale orange background (`--color-warning-soft`); orange is never the background of long text, and text stays in ink. Nothing else is orange.
4. **Red is for destructive actions.** Delete a group, replace data on import. Nothing else is red.
5. **Sky is for titles.** Every title gets the same treatment: page titles are followed by the wavy separator drawn in sky, section titles are preceded by a small sky square. Green only fills the active days of the weekday picker (so "every day selected" reads at a glance). Never elsewhere on controls. Other states are expressed with fill (white / grey / black inverted), border style (solid / dashed) and text color.
6. **Outlines everywhere.** Interactive elements and containers have a solid 2 px border in the ink color.
7. **Hard shadows only.** Offset shadows with no blur (`2px 2px 0`), never soft shadows. No gradients, no blur, no transparency.
8. **Rounded, not pill-shaped.** Soft radius on controls and cards; chips, timer, progress bars and switches are rounded rectangles (6 px), only true circles (warning indicator, collapsed timer) are fully round. The wavy line under page titles and the square marker before section titles are the only decorations.
9. **System fonts.** System sans-serif with strong weight contrast, monospace tabular digits for every time value. No web font.
10. **Physical feedback.** Buttons move with their shadow: lift on hover, press down on click.
11. **Minimal.** One primary (yellow) action per screen at most. No icons without purpose. The only illustrations are Mike, the mascot, one at a time and only where [02](./02-components.md) lists him.
12. **Same language everywhere.** Popup, settings, blocking screen and timer share the same tokens and components.
13. **Two themes.** Light and dark, following the system preference (`prefers-color-scheme`). No manual switch. Dark mode is not glaring: light grey outlines, dark grey shadows, slightly toned-down colors.
14. **Accessible.** WCAG AA contrast for text, visible focus ring, hit areas >= 44 px on touch, `prefers-reduced-motion` respected.

## Files

| File                                             | Content                                                      |
| ------------------------------------------------ | ------------------------------------------------------------ |
| [01-design-tokens.md](./01-design-tokens.md)     | Colors (light/dark), type, spacing, borders, shadows, motion |
| [02-components.md](./02-components.md)           | Buttons, inputs, switches, cards, chips, progress bars...    |
| [03-in-page-ui.md](./03-in-page-ui.md)           | Blocking screen and countdown timer                          |
| [04-extension-pages.md](./04-extension-pages.md) | Popup, settings, onboarding layouts                          |
