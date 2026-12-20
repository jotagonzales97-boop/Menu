/**
 * Cuts long writing into bites a small page can hold, only between sentences.
 * The first bite may be shorter (it shares its page with a photo); a sentence longer than its room stays whole.
 */
export function pieces(paragraphs: readonly string[], first: number, rest: number): string[] {
  const out: string[] = [];
  for (const paragraph of paragraphs) {
    let bite = '';
    // a sentence ends at . ! or ? (with its closing quote) followed by a space
    for (const sentence of paragraph.split(/(?<=[.!?]["\u201d\u00bb]?)\s+/)) {
      const room = out.length ? rest : first;
      if (bite && bite.length + 1 + sentence.length > room) {
        out.push(bite);
        bite = sentence;
      } else bite = bite ? `${bite} ${sentence}` : sentence;
    }
    if (bite) out.push(bite);
  }
  return out;
}
