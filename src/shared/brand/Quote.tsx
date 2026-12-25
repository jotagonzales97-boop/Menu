import { housesText } from '@/config/strings/houses';

/** What a guest said, next to the thing they said it about. */
export function Quote({ author, text }: { author: string; text: string }) {
  return (
    <figure class="hm-quote">
      <span class="hm-quote__stars" aria-hidden="true">
        {housesText.quote.stars}
      </span>
      <blockquote>{text}</blockquote>
      <figcaption>
        <strong>{author}</strong> {housesText.quote.source}
      </figcaption>
    </figure>
  );
}
