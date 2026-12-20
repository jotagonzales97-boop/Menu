import { assets } from '@/config/assets';
import { guide as cfg } from '@/config/guide';
import { guideText as T } from '@/config/strings/guide';
import { useState } from 'preact/hooks';

/**
 * The food of Sucre as sheets of a menu. Closed, a sheet is only its photo and the name; touched, the
 * photo moves to one side and what there is to know comes in on the other. One is open at a time.
 */
export function Plates() {
  const s = T.food;
  const [open, setOpen] = useState('');
  return (
    <ul class="hm-wrap gd-plates">
      {[...s.dishes, s.ingredient].map((d) => (
        <li key={d.id}>
          <button type="button" class={`gd-plate${open === d.id ? ' is-open' : ''}`} aria-expanded={open === d.id} onClick={() => setOpen(open === d.id ? '' : d.id)}>
            <span class="gd-plate__inner">
              <span class="gd-plate__photo">
                <img src={assets.food[d.id]} alt="" loading="lazy" style={{ objectPosition: cfg.sheetFocus[d.id] }} />
                <strong class="gd-plate__name">{d.name}</strong>
              </span>
              <span class="gd-plate__words" aria-hidden={open !== d.id}>
                <small>{d.tag}</small>
                <strong>{d.name}</strong>
                <span>{d.text}</span>
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
