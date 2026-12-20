/* The drawings of the four doors to the guide: a small line mark on top and a flat picture at the foot. */

const marks = {
  alma: 'M12 3l9 16H3zM12 19v3',
  cocina: 'M3 13h18a9 7 0 0 1-18 0zM8 9c-2-2 2-3 0-5M13 9c-2-2 2-3 0-5M18 9c-2-2 2-3 0-5',
  cronicas: 'M4 4h7v16H4zM13 4h7v16h-7zM6 8h3M15 8h3M6 12h3M15 12h3',
  carta: 'M3 6h18v12H3zM3 7l9 7 9-7',
} as const;

type Door = keyof typeof marks;

export const DoorIcon = ({ id }: { id: Door }) => (
  <svg class="hm-door__icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={marks[id]} />
  </svg>
);

const pictures = {
  alma: (
    <>
      <circle class="a" cx="72" cy="26" r="13" />
      <path class="b" d="M8 100V52h9V40l8-10 8 10v12h9v48z" />
      <path class="c" d="M42 100V66q11-16 22 0 11-16 22 0v34z" />
    </>
  ),
  cocina: (
    <>
      <path class="c" d="M38 40q-9-9 0-18t0-16M60 40q-9-9 0-18t0-16" />
      <path class="b" d="M10 56h80q-4 34-40 34T10 56z" />
      <path class="a" d="M24 56q6-16 22 0zM48 56q12-22 30 0z" />
    </>
  ),
  cronicas: (
    <>
      <path class="b" d="M8 34q22-10 42 4v56q-20-12-42-4z" />
      <path class="c" d="M92 34q-22-10-42 4v56q20-12 42-4z" />
      <path class="a" d="M66 28h12v30l-6-7-6 7z" />
    </>
  ),
  carta: (
    <>
      <path class="b" d="M10 34h80v56H10z" />
      <path class="c" d="M10 34l40 32 40-32z" />
      <circle class="a" cx="50" cy="66" r="10" />
    </>
  ),
};

export const DoorArt = ({ id }: { id: Door }) => (
  <svg class="hm-door__art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    {pictures[id]}
  </svg>
);
