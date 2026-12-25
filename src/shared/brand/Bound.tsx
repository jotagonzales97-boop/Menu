/**
 * One bound of the mascot, going down, as a real chinchilla leaves it: the two small front paws land first, one after
 * the other, and the long hind feet come down side by side ahead of them. Cut in rhombuses, like her drawing.
 */
export const Bound = () => (
  <svg viewBox="-26 -38 52 76" aria-hidden="true">
    <defs>
      <path id="paw-hind" fill-rule="evenodd" d="M0-17 8-5 5 4H-5L-8-5ZM0-10 3.5-4 0 2-3.5-4ZM-7.5 4-3.5 10-7.5 17-11.5 10ZM0 7 4 13.5 0 21-4 13.5ZM7.5 4 11.5 10 7.5 17 3.5 10Z" />
      <path id="paw-front" d="M0-7 6-1 0 4-6-1ZM-6 2-3 6-6 11-9 6ZM0 5 3 9.5 0 15-3 9.5ZM6 2 9 6 6 11 3 6Z" />
    </defs>
    <use href="#paw-front" x="-8" y="-29" />
    <use href="#paw-front" x="8" y="-17" />
    <use href="#paw-hind" transform="translate(-13 15) rotate(6)" />
    <use href="#paw-hind" transform="translate(13 17) rotate(-6)" />
  </svg>
);
