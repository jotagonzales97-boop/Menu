import { assets } from '@/config/assets';
import { guide as cfg } from '@/config/guide';
import { guideText as T } from '@/config/strings/guide';
import { useState } from 'preact/hooks';

/**
 * The lines of the food menu. Closed, a line is a small photo and its name; touched, the photo moves
 * to one side and what there is to know comes in on the other. One is open at a time.
 */
export function Plates() {
  const s = T.food;
  const [open, setOpen] = useState('');
  return (
    <ul class="gd-plates">
      {[...s.dishes, s.ingredient].map((d) => (
        <li key={d.id}>
          <button type="button" class={`gd-plate${open === d.id ? ' is-open' : ''}`} aria-expanded={open === d.id} onClick={() => setOpen(open === d.id ? '' : d.id)}>
            <span class="gd-plate__photo">
              <img src={assets.food[d.id]} alt="" loading="lazy" style={{ objectPosition: cfg.plateFocus[d.id] }} />
              <strong>{d.name}</strong>
            </span>
            <span class="gd-plate__fold" aria-hidden={open !== d.id}>
              <span class="gd-plate__words">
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
