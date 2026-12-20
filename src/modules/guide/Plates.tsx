import { assets } from '@/config/assets';
import { guideText as T } from '@/config/strings/guide';
import { useState } from 'preact/hooks';

/**
 * The dishes of the food menu as cards: the photo and the name in front; touched, the card turns over
 * and tells about it. One is turned at a time.
 */
export function Plates() {
  const s = T.food;
  const [open, setOpen] = useState('');
  return (
    <ul class="gd-plates">
      {[...s.dishes, s.ingredient].map((d) => (
        <li key={d.id}>
          <button type="button" class={`gd-plate${open === d.id ? ' is-open' : ''}`} aria-pressed={open === d.id} onClick={() => setOpen(open === d.id ? '' : d.id)}>
            <span class="gd-plate__turn">
              <span class="gd-plate__front" aria-hidden={open === d.id}>
                <img src={assets.food[d.id]} alt="" loading="lazy" />
                <strong>{d.name}</strong>
              </span>
              <span class="gd-plate__back" aria-hidden={open !== d.id}>
                <strong>{d.name}</strong>
                <small>{d.tag}</small>
                <span>{d.text}</span>
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
