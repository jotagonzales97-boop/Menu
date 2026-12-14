/**
 * The real-time 3D stage: cafe table + pop-up card. Every number that shapes the look lives here.
 *
 * Positions are in DESIGN coordinates, the same ones used by tools/blender/build_cafe.py
 * (metres, z up, the wall with the map at y = 0). The stage code converts them to three.js axes.
 * Colours are plain numbers (0xRRGGBB) because three.js takes numbers; tints that must be
 * brighter than 1 are linear [r, g, b] triples, like the Blender materials.
 */
export type Vec3 = readonly [number, number, number];
export type Tint = readonly [number, number, number];

export const stage = {
  room: { xMin: -3.5, xMax: 3.0, yMin: 0, yMax: 3.9, height: 3.6, tableTop: 0.77 },

  color: {
    background: 0x2a1d14,
    wallTint: [1.1, 1.14, 1.22] as Tint,
    ceilingTint: [1.1, 1.1, 1.15] as Tint,
    floorTint: [2.3, 1.7, 1.15] as Tint,
    tableTint: [0.56, 0.34, 0.19] as Tint,
    mapWoodTint: [0.42, 0.26, 0.17] as Tint,
    /** The banquette: cream tufted seat, chrome feet; the slab behind the photographed back. */
    backBody: 0x7a8456,
    backSheen: 0xc4cc9c,
    /** Greys that shade the velvet (multiplied with its colour): puffy centre, pinched seams, darker foot. */
    shade: { mid: '#ffffff', edge: '#aaaaaa', foot: '#b8b8b8', seam: '#9a9a9a', fuzz: '#d4d4d4', seatSeam: '#a2a2a2', seatMid: '#ffffff', clear: 'rgba(0,0,0,0)', footShade: 'rgba(0,0,0,0.22)', tuftLight: 'rgba(255,255,255,0.2)', tuftDark: 'rgba(0,0,0,0.2)' },
    seat: 0xd3cfc3,
    foot: 0xe4e4e8,
    bauble: 0xc8453b,
    /** Sugar jar (black ceramic, bamboo lid, steel spoon) and napkin holder. */
    jar: 0x131315,
    lid: 0xd6a15c,
    spoon: 0xc4c4c8,
    baseGreen: 0x16311a,
    black: 0x070708,
    pillarGreen: 0x0b2412,
    ledWarm: 0xffd23a,
    ledLight: 0xffc93c,
    ledGreen: 0x59ff40,
    beam: 0xd0d0d6,
    lampTint: [0.9, 0.5, 0.1] as Tint,
    lampGlow: 0xff7312,
    bulb: 0xffe2b0,
    wire: 0x050505,
    wallText: '#0c0b0a',
    weaveBase: '#c89048',
    weaveStrand: '#7a4a1c',
    glass: 0xcfe6e0,
    salt: 0xf4f1ea,
    chrome: 0xd8d8dc,
    pot: 0x0b0b0c,
    soil: 0x2a1c12,
    cane: 0x6d8a3f,
    leaf: 0x2c5226,
    leafTip: 0x5b8a44,
    napkin: 0xfaf8f2,
    shelf: 0x4a3020,
    cup: 0xf2efe8,
    ambientSky: 0xdfe8ff,
    ambientGround: 0x8a6a4a,
    keyLight: 0xfff0dc,
    fillLight: 0xcfe0ff,
    rimLight: 0xffd9a8,
    lampLight: 0xffa24d,
  },

  light: {
    exposure: 1.0,
    ambient: 0.55,
    key: { pos: [-1.7, 2.6, 3.0] as Vec3, intensity: 2.6 },
    fill: { pos: [-2.3, 0.3, 2.2] as Vec3, intensity: 0.8 },
    rim: { pos: [1.6, 1.6, 2.8] as Vec3, intensity: 1.0 },
    lamp: { intensity: 0.9, distance: 4, decay: 1.4 },
    /** The gold LED strip in the pillar at the end of the table. */
    led: { pos: [-1.0, 0.3, 1.3] as Vec3, intensity: 0.9, distance: 3, decay: 1.5 },
    environment: 0.22,
    shadowMap: 2048,
  },

  /** Texture tiling in metres per repeat. */
  tile: { wall: 1.2, floor: 1.4, table: 0.36, map: 0.6 },

  pillars: {
    left: { x0: -1.32, x1: -0.99, led: -1.055, ledWidth: 0.014, depth: 0.11 },
    right: { x0: 1.68, x1: 1.82, led: 1.75, ledWidth: 0.01, depth: 0.09 },
  },

  banquette: {
    sideX: 0.46, // outer face of the back
    y0: 0.05,
    y1: 1.65,
    seatX0: -0.26, // seat front
    seatX1: 0.2, // seat back / start of the channelled back
    seatTop: 0.47,
    /** How far the back leans away from the table (radians). */
    lean: 0.17,
    /** Metres of upholstery per repeat of the photo-made seat texture (made from the cafe's own sofa photos). */
    tile: { seat: 0.3 },
    /** The seat is topped by `count` photographed tufted cushions with `gap` metres between them (negative = they overlap at the rounded corners); `selfLit` as for the back. */
    cushions: { count: 1, gap: 0, selfLit: 0.55 },
    /**
     * The back is a cut-out photo of the cafe's sofa (7 channels), as long as the banquette and `height` tall
     * (the photo's own proportions). It stands `nudge` behind the seat edge (negative = over the seat), sunk `sink`
     * into the seat, with a soft slab `thickness` metres deep behind it (inset and rounded to hide behind the photo's outline). `selfLit` is how much
     * of the photographed light it keeps on its own.
     */
    back: { height: 0.567, nudge: -0.02, sink: 0.015, thickness: 0.08, inset: 0.012, radius: 0.06, selfLit: 0.7 },
  },

  /**
   * The far wall of the cafe is a photo of the real place (measured on the photo: 150 px per metre), hung on the end wall:
   * `y` is the design y of its centre, `width` and `height` its size in metres (it runs floor to ceiling).
   */
  backdrop: { y: 1.635, width: 3.07, height: 3.6 },

  table: { length: 1.3, width: 0.8, y0: 0.12, x1: -0.33, corner: 0.24, thick: 0.034 },

  /** Where the things on the table stand: fractions across the width (0 = banquette edge) and along the length. */
  props: {
    plant: { f: 0.24, t: 0.1 },
    salt: { f: 0.27, t: 0.26 },
    napkins: { f: 0.24, t: 0.83 },
  },

  shelf: { pos: [1.435, 0.13] as readonly [number, number], top: 0.78, cup: [1.54, 0.15] as readonly [number, number] },

  lamp: { pos: [-0.3, 0.3, 1.75] as Vec3 },

  map: {
    width: 1.85,
    center: [0.62, 0, 1.78] as Vec3,
    centerLon: 5,
    thickness: 0.02,
  },
  wallText: { center: [0.4, 0.016, 3.12] as Vec3, width: 2.3, fontPx: 150 },

  /** The pop-up card standing on the table. 1 card unit = `unit` metres (the card is 10 x 7 units). */
  card: {
    unit: 0.032,
    /** Fractions across/along the table where the card centre is. */
    f: 0.5,
    t: 0.48,
    width: 10,
    height: 7,
    /** Opening: the cover turns this far around the far-edge hinge (degrees). */
    coverOpenDeg: 94,
    openSeconds: 2.4,
    closeSeconds: 1.8,
    /** Paper layers sit this much closer together than their drawn spacing (1 = as drawn). */
    depth: 0.22,
    /** The owner's counter picture (size in card units) and how high up it the product's base stands (fraction of its height). */
    table: { w: 5.4, h: 3.34, standAt: 0.69 },
    /** Payment screen after the order. */
    payEnabled: true,
    /** Product picture size (square, card units). */
    photo: 3.2,
    /** Hanging plants: two copies side by side, each this size, hanging from `top` units up (the top of the page). */
    plants: { w: 4.9, h: 3.36, top: 7, lift: 0.65 },
    /** The menu panels in card units: the three sheets are `sheetDepth` long and unfold toward the visitor from the standing page (`centreDepth` from the card front); the index opens to the left and the order to the right. */
    panels: { centreDepth: 6.4, sheetDepth: 15, sideDepth: 15, indexWidth: 8, orderWidth: 8, pxPerUnit: 180 },
    /**
     * The standing page shows the cart's products standing on the table of the backdrop picture, cut out.
     * Canvas size; `base` = where the feet rest (share of the canvas height), `maxH` = tallest a product may be
     * (same share); one row for up to `oneRowMax` products, else a back and a front row; `side` = free margin
     * at both sides (share of the width); `shadow` = contact shadow under each product.
     */
    showcase: {
      canvasW: 1200,
      canvasH: 840,
      oneRowMax: 3,
      oneRow: { base: 0.88, maxH: 0.66 },
      twoRows: { back: 0.72, front: 0.95, maxH: 0.44 },
      side: 0.06,
      shadow: 'rgba(22, 10, 6, 0.5)',
    },
  },

  /** Camera: a person standing at the aisle side of the table, looking toward the banquette. */
  camera: {
    fov: 30,
    near: 0.05,
    far: 30,
    /**
     * Poses. The distance is computed so the whole card (and, open, the standing page and the menu
     * sheet) fits the screen at ANY aspect ratio; `margin` is the fraction of the half-screen used,
     * `shiftY` lifts the content above the centre to leave room for the buttons.
     */
    closed: { elevationDeg: 50, azimuthDeg: -8, margin: 0.94, shiftY: 0.0 },
    open: { elevationDeg: 32, azimuthDeg: 0, margin: 0.88, shiftY: 0.02 },
    /** Looking down at the panels, like the signing view of the original card. */
    /** Close-up of the middle sheet with the product standing behind it. */
    info: { elevationDeg: 58, azimuthDeg: 0, margin: 1.04, shiftY: 0.0, anchorBottom: true, fill: true },
    /** A bit closer and more from above on the middle sheet (second tap on it). */
    detail: { elevationDeg: 56, azimuthDeg: 0, margin: 0.86, shiftY: 0.02 },
    /** The product standing on the table (tap the photo). */
    product: { elevationDeg: 24, azimuthDeg: 0, margin: 0.55, shiftY: 0.0 },
    /** Menu / pay sheets covering the whole screen (no table around them), seen almost straight down so the move ends looking like a flat page. */
    read: { elevationDeg: 88, azimuthDeg: 0, margin: 1.03, shiftY: 0.0, cover: true, anchorBottom: true },
    /** Going from one sheet to another: a direct glide that tilts down toward the table halfway (more of the room shows) and lands flat on the sheet. */
    hop: { seconds: 1.15, dipDeg: 34, pullBack: 0.22 },
    /** The camera is directed, never dragged: these only bound the poses. */
    minElevationDeg: 14,
    maxElevationDeg: 89,
  },

  /** Palette of the New baby card (nest in the wood). */
  paper: {
    sky: '#d3eef2',
    skyLight: '#eaf7f4',
    sage: '#a9c9a4',
    leaf: '#6fae7c',
    leafDark: '#4c8d60',
    leafLight: '#97cfa0',
    mint: '#c6e6c8',
    blush: '#e9d8b4',
    pink: '#f2a3b3',
    butter: '#ffe08a',
    cream: '#fbf3e2',
    egg: '#9fd8d8',
    eggDark: '#74c0c2',
    brown: '#8a5a3a',
    bark: '#a9794e',
    deep: '#2f5a44',
    foil: '#6f4a2b',
    chick: '#ffd95a',
    chickBelly: '#fff0a8',
    beak: '#f0a23a',
    eye: '#16121c',
    cheek: '#f7a58f',
    tagInk: '#4a2c17',
    tagPaper: '#efe0c0',
    tagText: '#1a1410',
    meadow: '#b9dba6',
    meadowDark: '#a6d09a',
    skyBack: '#f0fbfa',
    skyBand: '#e4f7f8',
    cloud: '#ffffff',
    treeTop: '#cfecc8',
    edge: '#fff0d8',
    nestEdge: '#f3dcb8',
    nestInside: '#9a6c38',
    nestBowl: '#b98a4e',
    strawLight: '#dcb98c',
    strawMid: '#c49a66',
    chickEdge: '#fff6e6',
    white: '#ffffff',
    /** Menu panels: coffee-brown ink and margins, green bands, the logo's colours. */
    panelInk: '#3b2314',
    panelMuted: '#6a4a30',
    panelMargin: '#4A2C17',
    panelBand: '#489860',
    panelBandText: '#fbf3e2',
    panelRow: '#fffaf0',
    panelRowOn: '#f1d9a6',
    panelBtn: '#ecd5b0',
    panelBtnStrong: '#489860',
    glow: '#2fe27a',
    /** Paper table of the pop-up. */
    tableTop: '#d9a066',
    tableTopLight: '#ecc08a',
    tableMid: '#b97b45',
    tableDark: '#8a5a32',
    backdropShade: 'rgba(30, 20, 10, 0.35)',
    hillFar: '#b5ddb8',
    sunHalo: 'rgba(255, 233, 170, 0.45)',
    sunCore: '#ffe3a6',
    rimDark: '#3f7a52',
    rimMid: '#5a9a68',
    rimLight: '#7fb88a',
    pressedLeaf: '#bcd8b6',
    tagEdge: '#fff9ea',
    tagDash: '#8a5a3a',
    skyMid: '#f3faea',
    skyWarm: '#fff6dc',
    meadowDot: '#8fc49a',
    slab: ['#2f6b4a', '#f2f0ea', '#2f6b4a'],
    font: "'Poppins', 'Lato', 'Trebuchet MS', system-ui, sans-serif",
    fontSans: "'Lato', 'Trebuchet MS', system-ui, sans-serif",
    /** Calligraphy on the wall (Edwardian Script in the Blender render). */
    fontScript: "'Segoe Script', 'Snell Roundhand', 'Brush Script MT', cursive",
  },
} as const;
