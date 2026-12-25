# Arquitectura de Me Gusta Café

Plataforma web pensada para **celular**. Hoy: el **menú digital**. Mañana: sistema de cafetería, escuela de español y un portal que reúna todo. La arquitectura está hecha para que agregar eso sea sumar carpetas, no reescribir.

## Qué tomamos de `app-events` (Flutter) y qué cambiamos

| `app-events` (Flutter) | Aquí (web) | Por qué |
|---|---|---|
| `lib/config/theme/` único lugar de textos, colores, assets, links | `src/config/` (tokens, strings, assets, scene, app) | Cambiar un estilo = editar una constante, nunca un componente |
| Colores por **rol** (`onAccentColor`) | Igual (`onAccent`, `inkSoft`) | Un rebranding no rompe nombres |
| Test + hook que **rechazan** valores escritos a mano | `tools/rules.mjs` (test + hook de edición) | La regla se cumple sola, no por disciplina |
| `domain/data/ui` con contratos abstractos | `core` / `data` / `modules` con contratos (`MenuSource`) | Cambiar de archivo estático a API sin tocar la UI |
| 4 archivos por feature (modelo, datasource, repo, provider) | 1 contrato + 1 implementación + 1 módulo | Menos archivos, mismo desacople |
| Firebase en cada lectura | Datos empaquetados + caché, ≤ 1 petición por visita | Velocidad y menos servidor |
| Provider + GetIt | Signals + `services.ts` | ~3 KB, sin boilerplate |
| `CLAUDE.md` + skills + hooks (no commit) | Igual, pero **aquí sí se hace commit** | Decisión del dueño del proyecto |

## Capas

```
src/
├─ config/    ← valores: tokens de diseño, textos (es), assets, geometría de la escena, switches
├─ core/      ← TypeScript puro: tipos, parseo seguro, selectores, dinero. Sin DOM ni framework
├─ data/      ← implementa contratos de core (fuente estática + caché local)
├─ shared/    ← piezas de UI, estilos base y animaciones reutilizables
├─ modules/   ← una carpeta por funcionalidad (menu hoy; cafe, school, hub mañana)
├─ app/       ← shell: router, registro de módulos, raíz de composición (services.ts)
└─ content/   ← datos del negocio (menu.json)
```

Quién puede importar a quién (lo verifica `npm run test:arch`):

```
core      → nada
config    → assets
data      → core, config
shared    → core, config
modules/X → core, config, shared, app/services   (nunca data/, nunca otro módulo)
app       → todo (aquí se conecta)
```

## Flujo de datos (rápido por diseño)

```
content/menu.json ──bundle──▶ StaticMenuSource ──current()──▶ módulo (render INSTANTÁNEO)
                                   │  └─ localStorage (copia más nueva)
                                   └─ refresh(): máx. 1 petición condicional por visita,
                                      sólo si hay VITE_MENU_URL y la versión es mayor
```

- **Sin spinner**: el menú se pinta desde el bundle/caché; la red sólo lo mejora.
- **Offline**: PWA con precache del shell; tras la primera visita funciona sin conexión.
- **Cálculos en el dispositivo**: orden de páginas, formato de precios, filtros y (mañana) totales del pedido son funciones puras en `core/`.
- **Un chunk por módulo**: el portal no paga el peso del menú ni de la escuela hasta que se visita.
- **Presupuesto de peso** (`npm run budget`): JS inicial ≤ 30 KB gz (hoy ≈ 10 KB), cada módulo ≤ 20 KB gz (menú ≈ 3 KB).
- **Animaciones** sólo con `transform`/`opacity` (zoom FLIP del cuaderno, scroll-snap nativo para pasar páginas).
- **Tema inline en el HTML**: `vite.config.ts` convierte los tokens a variables CSS en build; el primer pintado ya tiene colores y no corre JS para estilos.

## El menú (módulo `menu`)

1. `Scene`: render de Blender (formato celular) con un único botón: el cuaderno. Su posición vive en `config/scene.ts` en **porcentajes de la imagen**, así al cambiar el render sólo se ajustan 4 números.
2. Tocar el cuaderno → `Notebook` ocupa toda la pantalla con zoom desde la posición del cuaderno (FLIP).
3. Páginas deslizables: arriba la imagen del producto, abajo el contenido. Las pestañas saltan entre categorías.
4. Estados: `menu` (signal) arranca con la mejor copia local; si llega una versión mayor se actualiza solo.

## Cómo cambiar cosas

| Quiero cambiar | Dónde |
|---|---|
| Colores, tipografías, espacios, velocidad de animación | `src/config/theme/tokens.ts` |
| Cualquier texto visible | `src/config/strings/es.ts` |
| Imagen de la escena / posición del cuaderno | `src/config/assets.ts` y `src/config/scene.ts` |
| Productos, precios, categorías | `src/content/menu.json` (subir `version`) |
| Agregar idioma (escuela de español) | nuevo `strings/en.ts` con la forma de `Strings`, elegir en `strings/index.ts` |
| Pasar de archivo estático a API | nueva implementación en `data/`, cambiarla en `app/services.ts` |

## Cómo agregar un módulo (cafetería, escuela, portal)

1. Contratos y lógica pura en `src/core/<feature>/` (+ tests).
2. Implementación en `src/data/<feature>/` y registro en `app/services.ts`.
3. Carpeta `src/modules/<id>/` con `index.ts` (export default) y sus componentes.
4. Una línea en `src/app/modules.ts`. El test falla si la carpeta no está registrada.

Skill de Claude: `/new-module`. Para cambios de look: `/restyle`.

## Reglas automáticas

`tools/rules.mjs` es la única definición. La usan:
- `tests/architecture/rules.test.ts` (todo `src/`, también verifica que cada `var(--x)` exista en los tokens y que los módulos estén registrados);
- el hook `.claude/hooks/check-rules.mjs` (cada archivo editado, feedback inmediato).

Detecta: imports entre capas prohibidos, módulos que se importan entre sí, APIs del navegador en `core/`, colores/URLs/rutas de assets/textos escritos a mano fuera de `config/`, y texto en español fuera de `config/strings` y `content/`.

## Despliegue

Es un sitio estático (`npm run build` → `dist/`). Está publicado en Vercel: cada push a `main` se publica solo (`vercel.json`). También sirve en Cloudflare Pages, Netlify o cualquier CDN (`public/_redirects`). Sin servidor propio para el menú; el del directorio de negocios está en `docs/SALIR-A-PRODUCCION.md`.
