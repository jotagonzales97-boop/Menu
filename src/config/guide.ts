/** City guide: how far a card must be dragged to be decided, how it leaves, and where what is kept is stored. */
export const guide = {
  /** Which part of each photo a card keeps when it has to crop it (CSS object-position); the middle if not named. */
  focus: { libertad: '50% 85%', cretacico: '50% 20%', orcko: '50% 80%', eiffel: '50% 30%', catedral: '50% 30%', socapampa: '50% 70%', maragua: '50% 45%' } as Record<string, string>,
  /** The home page doors coming up with the scroll (see core/guide/rise.ts); `stagger` delays each in turn. */
  rise: { from: 1, span: 0.68, stagger: 0.1 },
  savedKey: 'megusta.guide.saved',
  swipe: { threshold: 90, tilt: 0.06, outMs: 260 },
} as const;
