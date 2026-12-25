const icons = {
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z',
  skip: 'M6 6l12 12M18 6L6 18',
  undo: 'M9 8L5 12l4 4M5 12h9a5 5 0 0 1 0 10',
  about: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5',
  filters: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
} as const;

export const Icon = ({ id }: { id: keyof typeof icons }) => (
  <svg class="ex-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={icons[id]} />
  </svg>
);
