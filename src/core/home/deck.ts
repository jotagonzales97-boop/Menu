/** A new random order of `count` cards whose first one is not `after`, the card on show. `random` is in [0, 1). */
export function shuffled(count: number, after: number, random: () => number): number[] {
  const deck = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  if (count > 1 && deck[0] === after) [deck[0], deck[count - 1]] = [deck[count - 1]!, deck[0]!];
  return deck;
}
