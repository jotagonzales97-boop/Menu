/**
 * Every image/icon the UI uses. Imported through Vite so files get hashed names
 * and long-term cache. Swap a file (same name) or change the import to replace art.
 *
 * `scene` is the Blender render shown as the menu entry; the notebook position on
 * top of it is configured in ./scene.ts.
 */
import stageFloorDiff from '../assets/stage/floor-diff.webp';
import stageFloorNor from '../assets/stage/floor-nor.webp';
import stageWallDiff from '../assets/stage/wall-diff.webp';
import stageWallNor from '../assets/stage/wall-nor.webp';
import stageTableDiff from '../assets/stage/table-diff.webp';
import stageTableNor from '../assets/stage/table-nor.webp';
import stageMapDiff from '../assets/stage/map-diff.webp';
import stageBackrest from '../assets/stage/backrest.webp';
import stageCushion from '../assets/stage/cushion.webp';
import stageSeatDiff from '../assets/stage/seat-diff.webp';
import stageBackdrop from '../assets/stage/backdrop.webp';
import stageChalkboard from '../assets/stage/chalkboard.webp';
import brandLogo from '../assets/brand/logo.webp';
import brandBackdrop from '../assets/brand/backdrop.webp';
import brandBeans from '../assets/brand/beans.webp';
import brandMarble from '../assets/brand/marble.webp';
import lodgingHero from '../assets/lodging/hero.webp';
import lodgingSign from '../assets/lodging/sign.webp';
import lodgingPrivate from '../assets/lodging/private.webp';
import lodgingSharedbath from '../assets/lodging/sharedbath.webp';
import lodgingFamily from '../assets/lodging/family.webp';
import lodgingDorm from '../assets/lodging/dorm.webp';
import lodgingRoof from '../assets/lodging/roof.webp';
import lodgingHall from '../assets/lodging/hall.webp';
import lodgingLiving from '../assets/lodging/living.webp';
import lodgingTerrace from '../assets/lodging/terrace.webp';
import roomLight from '../assets/home/room-light.webp';
import roomMesh from '../assets/home/room.bin?url';
import siteRoom from '../assets/site/room.webp';
import sitePlaza from '../assets/site/plaza.webp';
import siteDinosaurs from '../assets/site/dinosaurs.webp';
import siteRecoleta from '../assets/site/recoleta.webp';
import siteSchool from '../assets/site/school.webp';
import siteCafe from '../assets/site/cafe.webp';
import siteLogo from '../assets/site/logo.webp';
import siteIsotype from '../assets/site/isotype.webp';
import siteHeadline from '../assets/site/headline.woff2';
import sucrePlaza from '../assets/sucre/plaza.webp';
import sucreLibertad from '../assets/sucre/libertad.webp';
import sucreArcos from '../assets/sucre/arcos.webp';
import sucreCatedral from '../assets/sucre/catedral.webp';
import sucreFelipe from '../assets/sucre/felipe.webp';
import sucreGlorieta from '../assets/sucre/glorieta.webp';
import sucreHuellas from '../assets/sucre/huellas.webp';
import sucreTorre from '../assets/sucre/torre.webp';
import sucreMuseo from '../assets/sucre/museo.webp';
import portalBarroco from '../assets/portals/barroco.webp';
import portalClasico from '../assets/portals/clasico.webp';
import portalLibertad from '../assets/portals/libertad.webp';
import portalRecoleta from '../assets/portals/recoleta.webp';
import almaLibertad from '../assets/alma/libertad.webp';
import almaGlorieta from '../assets/alma/glorieta.webp';
import almaCretacico from '../assets/alma/cretacico.webp';
import almaBolivar from '../assets/alma/bolivar.webp';
import almaPlaza from '../assets/alma/plaza.webp';
import almaRecoleta from '../assets/alma/recoleta.webp';
import almaOrcko from '../assets/alma/orcko.webp';
import almaNeri from '../assets/alma/neri.webp';
import almaCementerio from '../assets/alma/cementerio.webp';
import almaEiffel from '../assets/alma/eiffel.webp';
import almaCatedral from '../assets/alma/catedral.webp';
import almaSocapampa from '../assets/alma/socapampa.webp';
import almaMaragua from '../assets/alma/maragua.webp';
import almaCascadas from '../assets/alma/cascadas.webp';
import almaRupestres from '../assets/alma/rupestres.webp';
import almaAbout from '../assets/alma/about.webp';
import guideWindow from '../assets/guide/window.webp';
import guideFlags from '../assets/guide/flags.webp';
import notebookLeaf from '../assets/guide/notebook.webp';
import notebookCover from '../assets/guide/notebook-cover.webp';
import merchShirt from '../assets/merch/shirt.jpg';
import merchChest from '../assets/merch/chest.jpg';
import merchSleeve from '../assets/merch/sleeve.jpg';
import merchCap from '../assets/merch/cap.jpg';
import merchCapback from '../assets/merch/capback.jpg';
import merchBadge from '../assets/merch/badge.jpg';
import merchNotebook from '../assets/merch/notebook.jpg';
import merchPin from '../assets/merch/pin.jpg';
import merchPen from '../assets/merch/pen.jpg';
import oldPaper from '../assets/guide/old-paper.webp';
import deskTable from '../assets/guide/table.webp';
import doorCocina from '../assets/doors/cocina.webp';
import doorCronicas from '../assets/doors/cronicas.webp';
import doorCarta from '../assets/doors/carta.webp';
import markAlma from '../assets/doors/mark-alma.webp';
import markCocina from '../assets/doors/mark-cocina.webp';
import markCronicas from '../assets/doors/mark-cronicas.webp';
import markCarta from '../assets/doors/mark-carta.webp';
import menuSheet from '../assets/food/sheet.webp';
import foodChorizo from '../assets/food/chorizo.webp';
import foodSaltena from '../assets/food/saltena.webp';
import foodMondongo from '../assets/food/mondongo.webp';
import foodPicante from '../assets/food/picante.webp';
import foodChocolate from '../assets/food/chocolate.webp';
import foodAjenjo from '../assets/food/ajenjo.webp';
import foodAji from '../assets/food/aji.webp';
import innWifi from '../assets/inn/wifi.webp';
import innHistoric from '../assets/inn/historic.webp';
import innWhatsapp from '../assets/inn/whatsapp.webp';
import innWeave from '../assets/inn/weave.webp';
import buttonRed from '../assets/buttons/red.webp';
import buttonWhite from '../assets/buttons/white.webp';
import buttonCafe from '../assets/buttons/cafe.webp';
import buttonBlack from '../assets/buttons/black.webp';
import gateTable from '../assets/gate/table.webp';
import introMascot from '../assets/intro/chinchilla.bin?url';
import paymentQr from '../assets/payment/qr.webp';
import productPlaceholder from '../assets/product/product-placeholder.svg';
import photoEspresso from '../assets/product/espresso.webp';
import photoLatte from '../assets/product/latte.webp';
import photoCapuchino from '../assets/product/capuchino.webp';
import photoMoquita from '../assets/product/moquita.webp';
import photoAffogato from '../assets/product/affogato.webp';
import photoMatcha from '../assets/product/matcha.webp';
import photoIcedLatte from '../assets/product/icedlatte.webp';
import photoColdBrew from '../assets/product/coldbrew.webp';
import photoFrappe from '../assets/product/frappe.webp';
import photoFrappeOreo from '../assets/product/frappeoreo.webp';
import photoFrutosRojos from '../assets/product/frutosrojos.webp';
import photoSmoothieVerde from '../assets/product/smoothieverde.webp';
import photoEsfirra from '../assets/product/esfirra.webp';
import photoEsfirra2 from '../assets/product/esfirra2.webp';
import photoPanini from '../assets/product/panini.webp';
import photoStrawberryMatcha from '../assets/product/strawberrymatcha.webp';
import photoStrawberryBase from '../assets/product/strawberrybase.webp';
import photoStrawberryIce from '../assets/product/strawberryice.webp';
import photoStrawberryMilk from '../assets/product/strawberrymilk.webp';
import stageChalkButton from '../assets/stage/chalk-button.webp';
import stageSheetIndex from '@/assets/stage/sheet-index.webp';
import stageSheetCentre from '@/assets/stage/sheet-centre.webp';
import stageSheetOrder from '@/assets/stage/sheet-order.webp';

/** Free photos of places, dishes and feasts, by file name (who took each one: config/credits.ts). */
const places = Object.fromEntries(Object.entries(import.meta.glob<string>('../assets/places/*.webp', { eager: true, import: 'default' })).map(([file, url]) => [file.split('/').pop()!.replace('.webp', ''), url]));

export const assets = {
  /** Logo (transparent) and the coffee-bean pattern printed on the card cover. */
  brand: { logo: brandLogo, beans: brandBeans, backdrop: brandBackdrop, marble: brandMarble },
  /** Payment QR image. This one is a SAMPLE picture: replace src/assets/payment/qr.webp with the cafe's real QR (empty string = not configured). */
  payment: { qr: paymentQr as string },
  /** A photo of the table as the 3D stage first shows it: backdrop of the welcome screen while the stage loads. */
  gate: { table: gateTable as string },
  product: {
    placeholder: productPlaceholder,
    /** Menu photos by the key used in `image` of src/content/menu.json (transparent cut-outs from the owner's menu). */
    photos: { espresso: photoEspresso, latte: photoLatte, capuchino: photoCapuchino, moquita: photoMoquita, affogato: photoAffogato, matcha: photoMatcha, icedlatte: photoIcedLatte, coldbrew: photoColdBrew, frappe: photoFrappe, frappeoreo: photoFrappeOreo, frutosrojos: photoFrutosRojos, smoothieverde: photoSmoothieVerde, esfirra: photoEsfirra, esfirra2: photoEsfirra2, panini: photoPanini, strawberrymatcha: photoStrawberryMatcha, strawberrybase: photoStrawberryBase, strawberryice: photoStrawberryIce, strawberrymilk: photoStrawberryMilk } as Record<string, string>,
  },
  /** Small Poly Haven (CC0) textures for the 3D stage; made by tools/blender/export_stage_textures.py. */
  stage: { floorDiff: stageFloorDiff, floorNor: stageFloorNor, wallDiff: stageWallDiff, wallNor: stageWallNor, tableDiff: stageTableDiff, tableNor: stageTableNor, mapDiff: stageMapDiff, backrest: stageBackrest, cushion: stageCushion, seatDiff: stageSeatDiff, backdrop: stageBackdrop, chalkboard: stageChalkboard, chalkButton: stageChalkButton, sheetIndex: stageSheetIndex, sheetCentre: stageSheetCentre, sheetOrder: stageSheetOrder },
  /** The living room of the lodging in 3D: its shape and the picture with its colours and its light (tools/blender/build_room.py). */
  room: { mesh: roomMesh as string, light: roomLight as string },
  /** The mascot of the home page intro (light 3D model, made by design/chinchilla/web.py). */
  intro: { mascot: introMascot as string },
  /** Home page: photos cut from the current site, logo marks and headline font from the brand manual. */
  site: { room: siteRoom, plaza: sitePlaza, dinosaurs: siteDinosaurs, recoleta: siteRecoleta, school: siteSchool, cafe: siteCafe, logo: siteLogo, isotype: siteIsotype, headlineFont: siteHeadline },
  /** Home page: views of Sucre that pass behind the running mascot. */
  sucre: [sucrePlaza, sucreLibertad, sucreArcos, sucreCatedral, sucreFelipe, sucreGlorieta, sucreHuellas, sucreTorre, sucreMuseo],
  /** The stone portals round the views of the city (config/portals.ts), cut out by tools/brand/cut_portals.py. */
  portals: { barroco: portalBarroco, clasico: portalClasico, libertad: portalLibertad, recoleta: portalRecoleta },
  /** Home page: the stops of the three days (portrait or wide, they are cut to an arch). */
  day: { plaza: almaPlaza, libertad: sucreLibertad, recoleta: almaRecoleta, catedral: almaCatedral, orcko: almaOrcko, chorizo: foodChorizo, glorieta: almaGlorieta, eiffel: almaEiffel, cementerio: almaCementerio, neri: almaNeri, chocolate: foodChocolate, ajenjo: foodAjenjo },
  /** Pictures a listing or a place of the guide can name (config/explore.ts, content/listings.json). */
  listings: { cafe: siteCafe, school: guideWindow, room: siteRoom, chorizo: foodChorizo, saltena: foodSaltena, chocolate: foodChocolate, ajenjo: foodAjenjo, libertad: sucreLibertad, glorieta: sucreGlorieta, cretacico: almaCretacico, bolivar: almaBolivar, plaza: almaPlaza, recoleta: almaRecoleta, orcko: sucreHuellas, neri: almaNeri, cementerio: almaCementerio, eiffel: almaEiffel, catedral: almaCatedral, socapampa: almaSocapampa, cascadas: almaCascadas, rupestres: almaRupestres, ...places } as Record<string, string>,
  /** The same ones for the tall cards of "what to do", where another cut looks better; the rest use the ones above. */
  tall: { libertad: almaLibertad, glorieta: almaGlorieta, orcko: almaOrcko, room: lodgingSign } as Record<string, string>,
  /** Cafe page: what stands on its shelf (cut out, transparent). */
  shelf: { latte: photoLatte, matcha: photoStrawberryMatcha, affogato: photoAffogato, moquita: photoMoquita, coldbrew: photoColdBrew, smoothie: photoFrutosRojos },
  /** City guide: its own views of Sucre plus small cuts from the capture of the current site (swap in the originals). */
  guide: { about: almaAbout, panorama: siteRecoleta, plaza: almaPlaza, libertad: almaLibertad, recoleta: almaRecoleta, maragua: almaMaragua, window: guideWindow, flags: guideFlags, rooftops: sucreCatedral, park: sucreTorre, museum: sucreMuseo, towers: sucreFelipe, glorieta: almaGlorieta, cretacico: almaCretacico, bolivar: almaBolivar, orcko: almaOrcko, neri: almaNeri, cementerio: almaCementerio, eiffel: almaEiffel, catedral: almaCatedral, socapampa: almaSocapampa, cascadas: almaCascadas, rupestres: almaRupestres },
  /** Home page: the picture at the foot of each door to the guide. */
  doors: { alma: sucreFelipe, cocina: doorCocina, cronicas: doorCronicas, carta: doorCarta },
  /** The woven Jalq'a creature that marks each door. */
  doorMarks: { alma: markAlma, cocina: markCocina, cronicas: markCronicas, carta: markCarta },
  /** Food page: the woven sheet of the menu (the owner's, lengthened to a phone's shape). */
  menuSheet,
  /** City guide: the owner's leaf for the chronicles' notebook, spine on the left. */
  notebookPage: notebookLeaf,
  /** City guide: the cover of the chronicles' notebook, title included. */
  notebookCover,
  /** City guide: a sheet of old paper, and the colonial table the chronicles and the letter lie on. */
  oldPaper,
  deskTable,
  merch: { shirt: merchShirt, chest: merchChest, sleeve: merchSleeve, cap: merchCap, capback: merchCapback, badge: merchBadge, notebook: merchNotebook, pin: merchPin, pen: merchPen },
  /** Food page: the owner's picture of each line (3:2). */
  food: { chorizo: foodChorizo, saltena: foodSaltena, mondongo: foodMondongo, picante: foodPicante, chocolate: foodChocolate, ajenjo: foodAjenjo, aji: foodAji },
  /** Home page, lodging: the cut-outs (transparent background) that hide in the four boxes. Swap in the final pictures here. */
  inn: { breakfast: photoCapuchino, wifi: innWifi, historic: innHistoric, whatsapp: innWhatsapp, weave: innWeave },
  /** Brand pages: the pictures the buttons are made of (ends kept, middle stretched; see shared/brand). */
  buttons: { red: buttonRed, white: buttonWhite, black: buttonBlack, cafe: buttonCafe },
  /** Lodging page: photos cut from the capture of the current site (small: swap in the originals). */
  lodging: { hero: lodgingHero, sign: lodgingSign, private: lodgingPrivate, sharedbath: lodgingSharedbath, family: lodgingFamily, dorm: lodgingDorm, roof: lodgingRoof, hall: lodgingHall, living: lodgingLiving, terrace: lodgingTerrace, room: siteRoom, cafe: siteCafe, school: siteSchool },
} as const;

/** Picture for a menu product: a bundled photo key, a full URL, or the placeholder when empty. */
export const productImage = (key: string): string => assets.product.photos[key] ?? (key || assets.product.placeholder);
