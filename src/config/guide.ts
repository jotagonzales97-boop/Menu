/** City guide: how far a card must be dragged to be decided, how it leaves, and where what is kept is stored. */
export const guide = {
  savedKey: 'megusta.guide.saved',
  swipe: { threshold: 90, tilt: 0.06, outMs: 260 },
} as const;
