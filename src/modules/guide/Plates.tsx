import { useEffect, useRef, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { dishAt } from '@/config/strings/eats';
import { guideText as T } from '@/config/strings/guide';
import { calm, fly } from '@/shared/anim/fly';
import { Icon } from '@/shared/listings/Icon';
import { route, toggleStop } from '@/shared/listings/route';
import { eatPlaces, mapUrl } from '@/shared/listings/show';

const s = T.food;

/** Where to try a dish: the place, what it costs, its map and the visitor's list. */
function Where({ dish, photo }: { dish: string; photo: () => Element }) {
  const places = eatPlaces.filter((p) => dishAt[dish]?.includes(p.id));
  if (!places.length) return null;
  return (
    <div class="gd-where">
      <h3>{s.where}</h3>
      <ul>
        {places.map((p) => {
          const kept = route.value.includes(p.name);
          return (
            <li key={p.id}>
              <a href={mapUrl(p.query)} target="_blank" rel="noopener">
                <strong>{p.name}</strong>
                <small>
                  <Icon id="pin" /> {p.address || s.map}
                </small>
              </a>
              <button
                type="button"
                class={kept ? 'is-on' : ''}
                aria-pressed={kept}
                aria-label={`${kept ? s.saved : s.save}: ${p.name}`}
                onClick={() => {
                  const list = document.querySelector('[data-list]');
                  if (!kept && list) fly(p.photo, photo().getBoundingClientRect(), list);
                  toggleStop(p.name);
                }}
              >
                <Icon id="heart" />
                {kept ? s.saved : s.save}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The dishes as cards with two faces: in front the photo, the name and what it is in three words; touched, the card
 * turns over and tells what it is and where to try it. The first one turns by itself once, to show that they do.
 */
export function Plates() {
  const [open, setOpen] = useState('');
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (calm()) return;
    const first = list.current!.querySelector('.gd-plate__turn')!;
    const show = first.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(180deg)', offset: 0.28 }, { transform: 'rotateY(180deg)', offset: 0.7 }, { transform: 'rotateY(0)' }], { duration: 2600, delay: 900, easing: 'ease-in-out' });
    return () => show.cancel();
  }, []);

  return (
    <ul class="gd-plates" ref={list}>
      {[...s.dishes, s.ingredient].map((d) => {
        const turned = open === d.id;
        const flip = () => setOpen(turned ? '' : d.id);
        return (
          <li key={d.id} class={`gd-plate${turned ? ' is-open' : ''}`}>
            <div class="gd-plate__turn">
              <button type="button" class="gd-plate__front" aria-expanded={turned} tabIndex={turned ? -1 : 0} onClick={flip}>
                <img src={assets.food[d.id]} alt="" loading="lazy" />
                <strong>{d.name}</strong>
                <span>{d.tag}</span>
                <small>
                  <Icon id="turn" /> {dishAt[d.id] ? s.turn : s.turnOnly}
                </small>
              </button>
              <div class="gd-plate__back" {...{ inert: !turned }}>
                <h2>{d.name}</h2>
                <p>{d.text}</p>
                <Where dish={d.id} photo={() => list.current!.querySelector('.is-open')!} />
                <button type="button" class="gd-plate__close" onClick={flip}>
                  <Icon id="turn" /> {s.close}
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
