---
name: restyle
description: Change the look and feel of the MeGustaCafe site (colors, fonts, spacing, radius, motion, dark mode, scene/notebook position, copy). Use whenever the user asks to change a color, font, size, animation, text, or the position of the notebook over the scene.
---

# Restyle

Every visual value has one home. Change it there; do not touch components.

| Want to change | Edit |
|---|---|
| Colors, fonts, spacing, radius, animation speed, max width | `src/config/theme/tokens.ts` (role names, e.g. `accent`, `onAccent`) |
| Any visible text | `src/config/strings/es.ts` |
| Images and icons | `src/config/assets.ts` (and the file under `src/assets/`) |
| Scene render, notebook hotspot position/size/tilt | `src/config/scene.ts` (+ new image in `src/assets/scene/`) |
| Menu items, prices, categories | `src/content/menu.json` (raise `version`) |

Rules:
- Need a color that no role covers? Add a NEW ROLE in `tokens.ts` named by purpose (`danger`, `highlight`), never by hue. Then use `var(--color-<role>)`.
- A hex/rgb value, a text literal or an asset path inside `src/modules`, `src/shared` or `src/app` is rejected by the hook and by `npm run test:arch`. Move it to config instead.
- Dark mode or per-module themes: build another object with the same `Theme` shape and call `themeToCss` (in `src/config/theme/css.ts`) at runtime.
- After the change run `npm run check` and look at the result in a phone-sized viewport.
