/**
 * Design tokens: the ONLY place with colors, fonts, spacing and motion.
 *
 * Colors are named by ROLE (what they are for), never by hue, so a rebrand is a
 * value change here and nothing else. Every key becomes a CSS variable:
 *   color.onAccent -> --color-on-accent   (see app/theme.ts)
 * Components and CSS read `var(--color-...)`; the architecture test rejects any
 * hex/rgb literal outside src/config.
 */
export const theme = {
  color: {
    /** Page behind everything (also the letterbox around the scene). */
    background: '#EFE6D6',
    /** Cards, sheets. */
    surface: '#FFFFFF',
    /** Notebook pages. */
    paper: '#FBF6E9',
    /** Main text. */
    ink: '#2A1B12',
    /** Secondary text. */
    inkSoft: '#6E5848',
    /** Brand highlight (buttons, active tab). */
    accent: '#489860',
    /** Text/icons drawn on top of `accent`. */
    onAccent: '#FFFFFF',
    /** Warm secondary highlight (wood, prices). */
    warm: '#8F4300',
    /** Thin separators and notebook rules. */
    line: '#E2D6BF',
    /** Dim layer behind full-screen surfaces. */
    scrim: 'rgba(20, 12, 6, 0.55)',
    /** Soft drop shadow. */
    shadow: 'rgba(40, 24, 10, 0.28)',
    /** Image placeholder fill while loading. */
    placeholder: '#E4D8C2',
    /** Floor colour at the bottom edge of the scene render: fills the screen below it on tall phones. */
    sceneFloor: '#A6835F',
    /** Main call-to-action pill on the 3D stage (soft top, stronger bottom of the gradient). */
    cta: '#5FAE78',
    ctaStrong: '#3F8F5B',
    onCta: '#FBF3E2',
    /** Green light that says "start here" around the next thing to touch. */
    glow: '#2FE27A',
    /** Quiet pill over the 3D stage. */
    stagePill: 'rgba(47, 90, 68, 0.9)',
    onStagePill: '#F6EAD0',
    /** Chalk on the blackboard footer bar: icons (active) and quieter icons. */
    chalk: '#F3EEE0',
    chalkSoft: '#B8B2A2',
    /** Home page, from the brand manual: intense red, jet black and powder pink, plus the neutrals around them. */
    brand: '#D61A16',
    brandDeep: '#A9120F',
    brandBlack: '#050505',
    brandCard: '#171717',
    brandBlush: '#FFDCDC',
    brandWhite: '#FFFFFF',
    brandPaper: '#FDFBFB',
    brandText: '#1A1A1A',
    brandMuted: '#6B6B6B',
    brandMutedOnDark: '#A8A8A8',
    brandHairline: 'rgba(128, 128, 128, 0.24)',
    /** Darkening over the photos so text stays readable. */
    brandShadeSoft: 'rgba(0, 0, 0, 0.3)',
    brandShade: 'rgba(0, 0, 0, 0.72)',
    /** White light around the buttons. */
    brandGloss: 'rgba(255, 255, 255, 0.28)',
    brandWatermark: 'rgba(214, 26, 22, 0.08)',
    brandGhost: 'rgba(255, 220, 220, 0.2)',
    /** Lodging page: the cards that lead to the coffee shop (green) and the school (wine). */
    brandCafe: '#10240F',
    brandCafeInk: '#5FB878',
    /** City guide: the chocolate among the dishes. */
    brandGold: '#C99A2E',
    brandSchool: '#2A0F18',
    brandSchoolInk: '#FF4F70',
  },
  font: {
    body: "'Lato', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    /** Titles and names: the heavy rounded sans of the owner's menu. */
    heading: "'Poppins', 'Lato', system-ui, sans-serif",
    /** Handwritten feel for titles; swap for a self-hosted woff2 later. */
    display: "'Segoe Script', 'Snell Roundhand', 'Brush Script MT', cursive",
    /** Brand manual: Aztec Beat for headlines (completed in the same style), Inter for everything else. */
    headline: "'MGS Headline', 'Inter', system-ui, sans-serif",
    text: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  radius: { sm: '8px', md: '14px', lg: '22px', pill: '999px' },
  space: { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '40px' },
  motion: {
    /** Notebook zoom in/out. */
    zoom: '520ms',
    /** Page and tab changes. */
    quick: '180ms',
    ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
  },
  layout: {
    /** Phone first: wider screens get a centered phone-sized column. */
    maxWidth: '480px',
    /** Height of the icon footer of the menu (the safe-area inset is added by the stylesheet). */
    bar: '64px',
  },
} as const;

export type Theme = typeof theme;
