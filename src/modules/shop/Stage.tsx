import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { catalogue } from '@/config/shop';
import { shopText as T } from '@/config/strings/shop';
import { site } from '@/config/strings/site';
import { free, type OfficeState } from '@/core/office/office';
import { lockPage } from '@/shared/brand/lock';
import { cart, put } from './basket';
import { price } from './price';

export type Thing = (typeof catalogue)[number];

export interface Shot {
  entry: Thing;
  photo: number;
  /** Where the picture was when it was touched: it flies from there. */
  from?: DOMRect;
}

/** The big words of a picture: the same the home page says about it. */
const wordsOf = (src: string) => site.merch.items.find((m) => assets.merch[m.photo] === src)!;

/** One thing alone on the black: big words above and below, the picture in the middle, and how to take it. */
export function Stage({ shot, state, onClose, onCart }: { shot: Shot; state: OfficeState; onClose: () => void; onCart: () => void }) {
  const { entry } = shot;
  const p = state.products.find((x) => x.id === entry.id)!;
  const [name, line] = T.products[entry.id];
  const [photo, setPhoto] = useState(shot.photo);
  const [size, setSize] = useState(p.sizes[0]!);
  const picture = useRef<HTMLDivElement>(null);
  const words = wordsOf(entry.photos[photo]!);
  const have = free(state, p.id, size);
  const taken = cart.value.find((l) => l.product === p.id && l.size === size)?.qty ?? 0;
  const out = have === 0;
  const full = have !== null && taken >= have;

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const unlock = lockPage();
    addEventListener('keydown', key);
    return () => {
      removeEventListener('keydown', key);
      unlock();
    };
  }, []);

  useLayoutEffect(() => {
    const from = shot.from;
    const to = picture.current!;
    if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = to.getBoundingClientRect();
    to.animate({ transform: [`translate(${from.left + from.width / 2 - r.left - r.width / 2}px, ${from.top + from.height / 2 - r.top - r.height / 2}px) scale(${from.width / r.width})`, 'none'] }, { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }, []);

  return (
    <div class="sh-stage" role="dialog" aria-modal="true" aria-label={name}>
      <button type="button" class="hm-btn hm-btn--ghost sh-stage__close" onClick={onClose}>
        {T.close} {'\u2715'}
      </button>
      <div class="sh-stage__view" key={photo}>
        <p class="sh-stage__big">{words.top}</p>
        <div class="sh-stage__text sh-stage__text--left">
          <strong>{words.left[0]}</strong>
          <p>{words.left[1]}</p>
        </div>
        <div class="sh-stage__photo" ref={picture}>
          <img src={entry.photos[photo]} alt={name} />
        </div>
        <div class="sh-stage__text sh-stage__text--right">
          <strong>{words.right[0]}</strong>
          <p>{words.right[1]}</p>
        </div>
        <p class="sh-stage__big sh-stage__big--bottom">{words.bottom}</p>
      </div>
      {entry.photos.length > 1 && (
        <div class="sh-thumbs">
          {entry.photos.map((src, i) => (
            <button key={src} type="button" aria-pressed={i === photo} aria-label={T.photo(i + 1)} onClick={() => setPhoto(i)}>
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
      <div class="sh-buy">
        <h2>{name}</h2>
        <p>{line}</p>
        <p class="sh-buy__price">{price(p.price)}</p>
        {p.sizes.length > 1 && (
          <div class="sh-sizes" role="group" aria-label={T.size}>
            {p.sizes.map((z) => (
              <button key={z} type="button" aria-pressed={z === size} disabled={free(state, p.id, z) === 0} onClick={() => setSize(z)}>
                {z}
              </button>
            ))}
          </div>
        )}
        <p class="sh-buy__stock">{have === null ? T.unknown : out ? T.out : have <= 3 ? T.left(have) : T.in}</p>
        <button type="button" class="hm-btn hm-btn--brand" disabled={out || full} onClick={() => put(p.id, size)}>
          {out ? T.out : T.add}
        </button>
        {taken > 0 && (
          <p class="sh-buy__added" role="status">
            {T.added} ({taken})
            <button type="button" onClick={onCart}>
              {T.see}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
