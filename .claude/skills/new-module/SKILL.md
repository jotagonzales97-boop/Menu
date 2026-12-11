---
name: new-module
description: Add a new feature module to the MeGustaCafe site (cafe ordering system, Spanish school, hub/portal, or any new section) following the project architecture. Use whenever the user wants a new section, page group, system or "módulo" on the site, even if they only mention a screen.
---

# New module

A module is a vertical slice that loads lazily and never depends on another module. Read `CLAUDE.md` and `docs/ARCHITECTURE.md` first; copy the shape of `src/modules/menu`.

1. **Contracts first** (only if the module needs data): types and a `XxxSource` interface in `src/core/<feature>/`, plus pure functions (parsing with safe defaults, selectors, calculations). No DOM, no framework. Add tests in `tests/core/`.
2. **Implementation** in `src/data/<feature>/` (static JSON, localStorage cache, later an API). Register it in `src/app/services.ts` (add to the `Services` interface and the `services` object).
3. **Module folder** `src/modules/<id>/`: `index.ts` with `export { XxxModule as default } from './XxxModule'`, components, `state.ts` (signals), one CSS file. Use only core, config, shared and `@/app/services`.
4. **Register** in `src/app/modules.ts`: `{ id, path: '/<id>', load: () => import('@/modules/<id>') }`.
5. **Values**: text in `src/config/strings/es.ts` (new group), colors/spacing/motion from tokens (add a role to `tokens.ts` only if none fits), images in `src/config/assets.ts`, business data in `src/content/`.
6. **Shared needs**: if two modules need the same component, move it to `src/shared`, never import across modules.
7. **Verify**: `npm run check` (typecheck, tests, build, size budget). Each lazy chunk must stay under its budget in `scripts/check-budget.mjs`.

Never add a request per interaction: compute on the device, cache, batch writes.
