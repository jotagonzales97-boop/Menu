const icons = {
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z',
  skip: 'M6 6l12 12M18 6L6 18',
  undo: 'M9 8L5 12l4 4M5 12h9a5 5 0 0 1 0 10',
  about: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5',
  filters: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  turn: 'M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2',
  coin: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 12h.1M18 12h.1',
  send: 'M4 20l1.3-4.2A8 8 0 1 1 8.4 19zM9 9.2c.2 3 2.800 5.600 5.800 5.800l1-1.900-2-1-1 .8c-.9-.4-1.500-1-1.900-1.900l.8-1-1-2z',
  week: 'M4 6h16v14H4zM4 10.500h16M8 3.500v4M16 3.500v4M8 14.500h3M13.500 14.500h3',
  search: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L21 21',
  check: 'M4.500 12.500l5 5 10-11',
  note: 'M5 4h14v11l-5 5H5zM14 20v-5h5M8.500 9h7M8.500 12.500h4',
} as const;

export type IconId = keyof typeof icons;

export const Icon = ({ id }: { id: IconId }) => (
  <svg class="ls-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={icons[id]} />
  </svg>
);
