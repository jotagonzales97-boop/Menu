/** Reads a CSS time variable (e.g. "--motion-zoom") as milliseconds. */
export function cssMs(name: string): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return raw.endsWith('ms') ? parseFloat(raw) : parseFloat(raw) * 1000 || 0;
}

export function cssValue(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/**
 * FLIP zoom: animates `el` between `rect` (e.g. the notebook on the table) and its
 * own full-screen box using only transform + opacity (GPU, no layout per frame).
 * `reverse` plays from full-screen back to `rect`.
 */
export function zoomBetween(el: HTMLElement, rect: DOMRect, reverse = false): Animation {
  const end = el.getBoundingClientRect();
  const dx = rect.left + rect.width / 2 - (end.left + end.width / 2);
  const dy = rect.top + rect.height / 2 - (end.top + end.height / 2);
  const small = `translate(${dx}px, ${dy}px) scale(${rect.width / end.width}, ${rect.height / end.height})`;
  const frames: Keyframe[] = [
    { transform: small, opacity: 0.2 },
    { transform: 'none', opacity: 1 },
  ];
  return el.animate(reverse ? frames.reverse() : frames, {
    duration: cssMs('--motion-zoom'),
    easing: cssValue('--motion-ease'),
    fill: 'both',
  });
}
