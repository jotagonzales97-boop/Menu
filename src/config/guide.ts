/** City guide: how the photos are cut, and where what the visitor keeps is stored. */
export const guide = {
  /** Which part of each photo a card keeps when it has to crop it (CSS object-position); the middle if not named. */
  focus: { libertad: '50% 85%', cretacico: '50% 20%', orcko: '50% 80%', eiffel: '50% 30%', catedral: '50% 30%', socapampa: '50% 70%', maragua: '50% 45%', cafe: '72% 50%', bolivar: '62% 50%', neri: '45% 50%' } as Record<string, string>,
  savedKey: 'megusta.guide.saved',
} as const;
