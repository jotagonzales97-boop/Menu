/** City guide: how far a card must be dragged to be decided, how it leaves, and where what is kept is stored. */
export const guide = {
  /** Which part of each photo a card keeps when it has to crop it (CSS object-position); the middle if not named. */
  focus: { libertad: '50% 85%', cretacico: '50% 20%', orcko: '50% 80%', eiffel: '50% 30%', catedral: '50% 30%', socapampa: '50% 70%', maragua: '50% 45%' } as Record<string, string>,
  /**
   * The home page doors, played by the scroll (see useScene.ts). `title.appear/appearFor`: in screens of
   * approach; the rest in shares of the pinned scroll. Card n sets off at `from + n * every`.
   */
  doors: {
    title: { appear: 0.35, appearFor: 0.5, leave: 0.1, leaveFor: 0.14 },
    card: { from: 0.24, every: 0.17, takes: 0.17 },
  },
  /** Food page: which part of its photo each sheet keeps (CSS object-position). */
  sheetFocus: { chorizo: '10% 40%', saltena: '80% 20%', mondongo: '40% 55%', picante: '55% 90%', chocolate: '20% 70%', ajenjo: '75% 10%', aji: '50% 75%' } as Record<string, string>,
  savedKey: 'megusta.guide.saved',
  swipe: { threshold: 90, tilt: 0.06, outMs: 260 },
} as const;
