# MeGustaCafe

Mobile-first web platform for a cafe. Today: the digital menu (table scene -> tap the notebook -> full-screen swipeable pages). Planned: cafe system, Spanish school, a hub site. Preact + TypeScript + Vite, static PWA, fast and offline-first.

## Commands

```bash
npm run dev          # vite dev server (phone-sized column on desktop)
npm run typecheck
npm test             # core + architecture tests
npm run test:arch    # layer and design rules only
npm run build && npm run budget   # production build + gzip size budget
npm run check        # everything above
```

## Architecture (enforced by tests/architecture and the edit hook, both use tools/rules.mjs)

```
src/config/   design tokens, strings (es), assets, scene geometry, app switches. The ONLY place for values.
src/core/     pure TypeScript: types, parsing, selectors, money. No DOM, no framework, no browser APIs.
src/data/     implementations of core contracts (e.g. static menu source with cache). Only core + config.
src/shared/   UI primitives, styles, animation helpers used by several modules.
src/modules/  one folder per feature (menu, later cafe, school, hub). Lazy chunk each. Never import each other.
src/app/      shell: router, module registry, composition root (services.ts), App.
src/content/  business data (menu.json). Spanish allowed here.
```

- Modules may use only core, config, shared and `app/services`. Never `data/` directly, never another module. Shared code goes to `src/shared`.
- `app/services.ts` is the single place where contracts meet implementations.
- Register a module in `src/app/modules.ts`; a test fails if a folder is not registered.

## Conventions

- Code and comments are in English. Spanish lives only in `src/config/strings/es.ts` and `src/content/`.
- Never hardcode colors, text, asset paths or URLs outside `src/config`. Use `var(--color-...)` tokens in CSS, `S` for text, `assets` for images. Colors are named by role (`onAccent`, `inkSoft`), not hue. The rules reject violations.
- Style changes = edit `src/config/theme/tokens.ts` (or `config/scene.ts` for the scene). Components must not need edits for a restyle.
- Performance: compute on the device (filter, sort, totals, formatting), render from bundled/cached data first, at most one background request per visit, animate only `transform`/`opacity`. `npm run budget` must pass (initial JS <= 30 KB gz).
- Money is integer cents. Parse untrusted JSON with `parseMenu`-style functions: safe defaults, never throw.
- Tests mirror the structure under `tests/`. Tests assert correct behavior; a known bug is a test marked `it.skip('BUG: ...')`, reported to the user.

## Design: read docs/DISENO.md before drawing anything

The whole site (all but the digital menu, which keeps its own look and is not touched) is woven cloth, stone portals and the chinchilla. **Anything new follows `docs/DISENO.md`**: which cloth goes where, which ready-made piece to use (`shared/loom/pieces.tsx`: `Step` for more and less, `Switch`, `Figure`, `Woven`, `Hanging`, `ExitButton`, `Chin`), the icons (`config/icons.ts`), motion and weight limits, and a list to check before finishing. The cloths are declared in `config/loom.ts`, drawn once as small SVG pictures by `core/loom/cloth.ts` and named as `var(--scene-red)` and so on by `shared/loom/cloth.ts`.

## Portals

The owner's four stone portals (`shared/brand/Portal.tsx`, numbers in `config/portals.ts`, pictures cut by `tools/brand/cut_portals.py`) are the frame for photos of the city everywhere: no drawn arches or thick borders. Which one goes where: `home.portals` (first screen), `home.day` (one per stop of the plan) in `config/home.ts`; the school has the classic one and the cafe the white arcade.

## Loading and new versions

- A page left open while a new version goes up asks for files that are gone. `app/recover.ts` loads the site again (once), and the offline worker does the same for older copies of the site (`code` in `vite.config.ts`). If it still fails, the visitor gets a message and a button, never an endless "loading".
- The worker stores the light part of all pages on the first visit (about 530 KB); pictures, models and engines are stored as they are used (`app/offline.ts`, which also completes the menu once it is opened). Do not add pictures to `globPatterns`.
- Pages marked `ahead` in `app/modules.ts` are fetched while the visitor looks at the first one, and any page when its link is about to be pressed. Photos for cards: at most 900 px tall, about 100 KB.

## Workflow

- Unlike the Flutter reference repo (app-events), in THIS repo Claude may commit when the work is done and verified. Do not push unless asked.
- Commit style: short imperative subject (`menu: add notebook zoom`).
- Hooks (`.claude/settings.json`): after each edit the rules run on that file; before stopping, typecheck + tests run.
- Skills: `new-module` (add a feature module), `restyle` (change look and feel).
- Business content is placeholder until the owner provides it (`src/content/menu.json`).
- Menu entry = a real-time 3D stage (`src/modules/menu/stage/`, three.js): the cafe table from the Blender layout (`config/stage.ts`, same design coordinates as `tools/blender/build_cafe.py`) with the "New baby" pop-up card, a look-around camera and a different angle when the card opens. Every layer of the card is painted with canvas code (`paper.ts`), no image files. It loads lazily after the first paint; the Blender render (`config/scene.ts` hotspot) stays as poster and as fallback when WebGL fails. three.js has its own chunk and budget (`engine` in `scripts/check-budget.mjs`).

## Home page intro

- `modules/home/intro/`: once per visit, black screen, the brand container extruded in three.js (letters as polygons in `config/intro.ts`) and the chinchilla hopping out into the lens; tap or key skips, and reduced motion never plays it. Motion is pure math in `core/intro/choreography.ts` (timings and path in `config/intro.ts`).
- The mascot is one closed body made of overlapping parts, with the logo painted on it from the side (in profile she is the logo): `src/assets/intro/chinchilla.bin`, written by `python design/chinchilla/solid.py` (`design/` is local, not in git). Reader: `core/intro/model.ts`; drawing: `modules/home/mascot.ts`. Her joints (hop postures, legs solved from where the paws are) are in `core/mascot/rig.ts`, the gallop in `core/mascot/gait.ts`.

## Welcome screen, languages and ordering area

- On entry a welcome screen (`modules/menu/Gate.tsx`) covers the loading 3D table: language (es, en, fr, zh, hi), location permission, then "Enter the menu", which starts the card animation. Picking another language rebuilds the table (its painted words change).
- Languages: `appConfig.languages` + one file per language in `src/config/strings/` (same shape as `es.ts`, loaded lazily) + menu words in `src/content/i18n/<code>.json` (keys are the Spanish names of `menu.json`, applied by `core/menu/localize.ts`). To add a language: a strings file, an i18n json, a loader line in `config/strings/index.ts` and `app/services.ts`, and an entry in `appConfig.languages`.
- Ordering area: `appConfig.orderArea.zones` (circles for the cafe and the school). Empty = open from anywhere. Outside the area, or without location, the menu is browse-only; the position is read again when paying (`shared/place.ts`, `core/geo.ts`).
- Order brakes (client side only, there is no server): `appConfig.orderLimits` (`core/menu/guard.ts`): items per order, note length, cooldown between orders, orders per hour.
- Payment QR: `src/assets/payment/qr.webp` is a SAMPLE picture; replace it with the cafe's real QR.

## Brand pages

- `modules/home`, `modules/lodging` (`/lodging`), `/school` and `/cafe` share the header, footer, base styles and relief lettering in `shared/brand/`. Rooms and rates: `config/lodging.ts`; price math: `core/lodging/quote.ts`. Booking is a WhatsApp link (no server). Links between brand pages do not reload (`app/router.ts`); a `#anchor` is brought into view also on arriving, and then the intro is skipped.
- The city guide lives in `shared/guide/`: **La Cocina** (a full-screen menu inside the woven frame of `assets.menuSheet`, repeated with `border-image`, scrolling inside; dish cards that turn over, `Plates.tsx`, places per dish in `dishAt` of `config/strings/eats.ts`; photos in `assets.food`) and **Crónicas** (a notebook with turning leaves, `Cronicas.tsx`, engine `page-flip` loaded on entry; each chronicle is its own set of leaves; the reader's place is remembered while the app stays open; text in `config/strings/chronicles.ts`; leaf picture `assets.notebookPage`). They open inside the app on the home page and also by their own address (`/guide/cocina`, `/guide/cronicas`, `modules/guide`). The letter (`Carta`) is switched off, waiting for the owners: take off the comments in `home.extras` (`config/home.ts`) and in `GuideModule.tsx`.
- The home page is the introduction and, inside it, the app of the city: hero with three colonial portals (`Hero.tsx`, its ground fades into the dark of the app), the app (`modules/home/today/`), then lodging at night and the doors to the school and the cafe (`House.tsx`), the merch and the invitation for businesses (`shared/listings/JoinBand.tsx`). Order, on/off, the school's address and the WhatsApp number: `config/home.ts` (an empty link goes to the contact block). What shows up while scrolling: `useSeen.ts`.
- `/school` and `/cafe` are the own pages of Me Gusta Spanish and Me Gusta Cafe, each with its colours (text: `config/strings/houses.ts`). The home page only leads to them. The cafe page stays light and does not link to the menu while the menu is on hold; the school links to its existing site once `home.links.school` is set.
- Home: the things with the mark on them (`modules/home/Merch.tsx`, photos in `assets.merch`, text in `config/strings/site.ts` `merch`): a strip that slides sideways; the section stays on screen while the page scrolls and the strip goes by at the same pace; the one touched flies to the middle (FLIP with the Web Animations API, no animation library) and tells about itself with big words above and below and two short texts at the sides.
- After the intro the mascot leaves the header logo (on the home page the logo is drawn in code, `shared/brand/Lettering.tsx`, so her cell stays framed and empty), hops to the middle one of three stone portals of the city (`shared/brand/Portal.tsx`, `home.portals`; pictures in `assets.portals`, cut out by `tools/brand/cut_portals.py` from `design/portales/`, local), the one with the photos of `modules/home/Reel.tsx`, and runs round it (on wide screens round the three); on phones the portals are a strip that slides with the finger while she keeps to the middle of the screen, behind and in front, stopping to look at the visitor (`modules/home/Runner.tsx`, motion in `core/mascot/roam.ts`, path and stride in `config/roam.ts`). The living room of the lodging has no frame: it comes out of the dark (`sleep.room.lights`), its edges dissolve with CSS masks and its light spills into the night (`.hm-inn__halo`). Then she hops over its floor onto her woven bed, turns round and curls up asleep while the lights go down (`modules/home/Sleeper.tsx`, `core/mascot/sleep.ts`, `config/sleep.ts`; the paws stay planted while she turns, solved in `core/mascot/steps.ts`; the bed is built in `modules/home/bed.ts`, its Jalq'a creatures are drawn stitch by stitch in `sleep.weave`).
- That living room is a 3D model of the photo `assets.site.room`, seen with the photo's own camera (`sleep.room.camera`): scene in `modules/home/room-scene.ts`, reader in `core/home/room.ts`, files `src/assets/home/` (`room.bin` the shape, `room-light.webp` colours and light together). Without WebGL the photo stays. They are made in Blender, in this order: `tools/blender/build_room.py`, `render_room.py`, `mesh_room.py`, `texture_room.py` (the working folder with the camera and the .blend is `design/cuarto/`, local). Change the room there, never the files.

## What to do in Sucre: places, businesses and events

- The app is part of the home page but takes the whole screen (`modules/home/app/`, its own lazy chunk): the home page only shows a taste of it (`today/Teaser.tsx`, `#ahora`), and `#descubrir`, `#viaje` (also `#plan`) and `#hoy` open it (`app/state.ts`; "back" closes it). Its bar says "Qué hacer en Sucre", and the browser's own bar turns black (`shared/brand/useBar.ts`; the menu keeps cream). Three tabs:
  - **Descubrir** (`today/Picks.tsx`) is one view with no scroll: search, the guide (labelled "IA"; it is rule-based, not a model), a heart button with the saved list, groups, doors to La Cocina and Cronicas, and the pile of cards, which takes the height that is left (right keeps, left passes). No rank numbers. There is no `/explore` page: old addresses are in `appConfig.moved`; `#comer` opens the food.
  - **Mi viaje** (`Trip.tsx`, first `Dates.tsx`: days, and at what time one arrives and leaves): a card per day, then a timetable (morning, noon, afternoon, night) with paw prints (`core/home/trail.ts`; the user asked to keep this look) from white into black. A day holds only what the visitor put there: places, or things of their own with a time ("lunch with my family", `own` in `core/listings/itinerary.ts`). Each free part offers a suggestion (`core/listings/suggest.ts`: liked first, then the ranking; never closed, never twice, not before arriving or after leaving) to take or change.
  - **Hoy** (`Now.tsx`): what is next, the day as a list to tick off with a progress bar, what is coming as photo posts, by week, month and later, with who goes, "Voy" (also puts it in the trip) and "Invitar", and what to know before coming.
- **Did you go?** (`Went.tsx`): on a day that has come, "yes" or "no", and then pass to another day, leave for later or remove; on the last day what is left invites to stay one more night.
- **Keeping the trip** (`SaveTrip.tsx`): after 3 things kept the visitor is asked for a name (never twice). Test mode: only this device; real accounts need the server.
- **Two languages** for the site, apart from the menu's: Spanish in `config/strings/*.ts`, English over it in `config/strings/english/` (loaded before drawing only for who reads in English; `config/language.ts`, switch `shared/brand/LangSwitch.tsx`, default by the browser). New text goes in both. Still Spanish only: chronicles, join/business/admin, own listings. Place names are not translated: what was kept goes by them.
- **Weather**: MET Norway (free, its name must be shown), `config/weather.ts`, parser `core/weather/forecast.ts`, asked once and remembered for some hours (`data/weather/met.ts`). Without it the plan still works.
- **How to get there**: `GoButton` + `GoSheet` (`shared/listings/Way.tsx`): a map inside the page (`home.embed`) with the way on foot or by car. A page that shows the button must render `GoSheet` once.
- The pile itself is shared (`shared/listings/Deck.tsx`, `deck.css`). The first card shows by itself, once, that it turns over and that it is thrown to the sides. What is kept flies to the element marked `data-list` (`shared/anim/fly.ts`).
- The ranking is the order of the places in `config/explore.ts` (to see) and of `config/strings/eats.ts` (to eat): move a line to change it. It is the team's opinion and is never sold: paying listings go between one three and the next, labelled and without a number.
- What is kept and the days it was put on live on the visitor's device (`shared/listings/route.ts`); a day opens in Google Maps (`shared/listings/maps.ts`). Nothing is sent by WhatsApp: the owners' visitors will not do that (business contact and lodging booking links stay).
- **The guide** (`modules/home/today/Helper.tsx`, rules in `core/listings/advise.ts`, likings in `config/explore.ts` `likes` and `asked`): one can write to it (read by the words the sentence has) or let it ask (first visit, budget, likes, company), then recommendations with why, and "build my days". It is rule-based on the device, not a language model: a real one needs a server and a paid API key.
- **Businesses**: `/join` opens on the form itself (the user preferred that to registering first), one question at a time with the card making itself above,, and publishing makes the account, which carries the business name (its role); `/business` signs in or registers (`shared/listings/Register.tsx`). The home band (`JoinBand.tsx`) is only to be looked at, no form on it; no invented numbers or scarcity there.
- **"Vas a ir?"** (`Going` in `shared/listings/Card.tsx`, contract `Rsvps`): for anything with a date. In test mode the count is only this device's.
- Food places, hours, prices and dishes (`eats.ts`) and those of sights (`facts.ts`) come from public sources read in December 2026: the owners still have to confirm them. What is unknown is left out and not shown. Photos in `assets/places` have a free licence: author and licence in `config/credits.ts`, shown with the photo; one that is not of the place itself has no `real` and says so.
- The app, `/join` (`modules/join/Create.tsx`: the invitation a business or organiser makes, photo first, up to 3 more, draft or publish), `/business` (`modules/business`: their profile with drafts, waiting, confirmed, past, who is going, and the feasts coming; contract `Host`, test mode signs in with name and phone) and `/admin` (the team's panel) work on one directory of listings. Rules in `core/listings/` (types, safe parsing, ranking, form checks, route), dates and city time in `core/events/calendar.ts`; cards, detail window and form fields shared by the modules in `shared/listings/`.
- Order of the listings: plan (cover, featured, free; a paid plan counts until `planUntil`), then the team's boost (0-3), then stars (0-3), then a daily turn. What is paid is always labelled; stars are the team's opinion and are never sold.
- Nothing about a shown listing changes without the team: `/join/<id>` (linked from its detail window) sends a request (`Ask`: correct, take off, report; rules in `core/listings/asks.ts`) that waits in the "Pedidos" tab of `/admin`, with what would change next to how it is now. States: draft (only its owner sees it), pending, live, paused (hidden, nothing lost), blocked (hidden, and its phone cannot send anything else).
- Two implementations behind the contracts `Directory` and `Desk`, chosen in `app/services.ts`: `data/listings/device.ts` (this browser only, labelled as test mode, `/admin` open) and `data/listings/server.ts` (Supabase over plain HTTP, `/admin` asks for an account), used once `VITE_DIRECTORY_URL` and `VITE_DIRECTORY_KEY` are set (`.env.example`). Tables, access rules and setup steps: `supabase/schema.sql` (not yet run on a real project). Going live, step by step: `docs/SALIR-A-PRODUCCION.md`. The user decided to stay in demo mode, without sign-in, for now.
- Own listings: `src/content/listings.json`. Invented ones, loaded only from the panel in test mode: `src/content/listing-samples.json`. Prices and terms of the plans: `config/directory.ts` (0 = "price on request"; payment is confirmed by hand in the panel). Places, hours and feasts: `config/explore.ts`.

## Three users, the catalogue and the counter

- The three panels are apps apart from the site (`shared/brand/AppShell.tsx`: black, logo on top, sections at the thumb or at the side; no site header or footer). Shared pieces and classes (`pn-`) in `shell.css`.
- **Administrator** (`/admin`): "Inicio" (what waits, figures), "Negocios" (listings and editor), "Tienda" (inventory, holds, sales) and "Equipo" (cashiers, plans, businesses, each opening on demand). **Cashier** (`/caja`): sell by touching a picture, holds, sales, stock (`shared/shop/counter.tsx`). **Business** (`/business`): home (their picture in a portal, figures in the brand's numbers, what their card lacks), their cards, the city's dates and "Salir primero". No passwords yet: demo mode, everything on this device.
- **Catalogue** (`/tienda`, `modules/shop`): the things in `config/shop.ts`, words in `config/strings/shop.ts` (and English). Touching a picture opens it alone on the black with the home page's big words; "Agregar al carrito", and the cart holds it all with name and phone; picked up and paid in person, no online payment. A thing nobody priced says "a consultar" and one nobody counted says "por confirmar": never invent either.
- Rules of the counter in `core/office/office.ts`, kept by `data/office/device.ts` (`services.office`). There is no server version yet: a hold made on one phone does not reach the counter on another.

- The catalogue is a gallery: columns of pictures drifting up and down (still under the finger, static with reduced motion). Whatever covers the catalogue holds the page with `shared/brand/lock.ts`.
- **Demo**: in test mode the footer offers "Demo negocio / admin / cajero" (`/business#demo`, `/admin#demo`, `/caja#demo`): `services.demo` fills in made-up things (`content/demo.json`, labelled as examples) and walks in without a form.
