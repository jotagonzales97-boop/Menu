import { useState } from 'preact/hooks';
import { services } from '@/app/services';
import { catalogue, GROUPS } from '@/config/shop';
import { shopText as T } from '@/config/strings/shop';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { pieces } from './basket';
import { Cart } from './Cart';
import { price } from './price';
import { Stage, type Shot } from './Stage';
import './shop.css';

type Group = (typeof GROUPS)[number] | 'all';

/** Seconds each column takes to go once round: not the same, so they never move as one. */
const PACE = [34, 46, 40, 52];
/** Pictures a column holds at least, so it is taller than the wall. */
const TALL = 5;

/** Each column is the same pictures starting somewhere else, repeated until it is tall enough. */
function column(shots: Shot[], at: number): Shot[] {
  const from = Math.round((at * shots.length) / PACE.length);
  return Array.from({ length: Math.max(TALL, shots.length) }, (_, i) => shots[(from + i) % shots.length]!);
}

/** The catalogue as a gallery: columns of pictures going up and down; the one touched opens to be seen and put aside. */
export function ShopModule() {
  usePageTitle(T.page);
  const [state, setState] = useState(() => services.office.read());
  const [group, setGroup] = useState<Group>('all');
  const [open, setOpen] = useState<Shot | null>(null);
  const [basket, setBasket] = useState(false);
  const shots = catalogue
    .filter((c) => (group === 'all' || c.group === group) && state.products.find((p) => p.id === c.id)!.shown)
    .flatMap((entry) => entry.photos.map((_, photo) => ({ entry, photo })))
    // every thing shows once before any shows its second side
    .sort((a, b) => a.photo - b.photo);

  return (
    <div class="hm sh">
      <Header current="/tienda" />
      <main>
        <header class="sh-head hm-wrap">
          <p class="hm-kicker">{T.kicker}</p>
          <h1 class="hm-title">
            <Title a={T.title} b={T.accent} />
          </h1>
          <p>{T.lead}</p>
        </header>
        <div class="sh-groups" role="group">
          {(['all', ...GROUPS] as const).map((g) => (
            <button key={g} type="button" aria-pressed={g === group} onClick={() => setGroup(g)}>
              {g === 'all' ? T.all : T.groups[g]}
            </button>
          ))}
        </div>
        <div class={`sh-wall${open ? ' is-held' : ''}`} key={group}>
          {shots.length > 0 &&
            PACE.map((seconds, at) => (
              <div key={at} class="sh-col" style={{ animationDuration: `${seconds}s` }}>
                {/* twice over: when the first has gone by, the second is where it began */}
                {[0, 1].map((turn) =>
                  column(shots, at).map(({ entry, photo }, i) => {
                    const p = state.products.find((x) => x.id === entry.id)!;
                    const name = T.products[entry.id][0]!;
                    const copy = turn > 0 || i >= shots.length;
                    return (
                      <button key={`${turn}-${i}`} type="button" class={`sh-shot${turn ? ' is-copy' : ''}`} aria-hidden={copy || at > 0} tabIndex={copy || at > 0 ? -1 : 0} aria-label={T.view(name)} onClick={(e) => setOpen({ entry, photo, from: e.currentTarget.getBoundingClientRect() })}>
                        <img src={entry.photos[photo]} alt="" />
                        <span>
                          <strong>{name}</strong>
                          <small>{price(p.price)}</small>
                        </span>
                      </button>
                    );
                  }),
                )}
              </div>
            ))}
        </div>
      </main>
      <Footer />
      {pieces() > 0 && !open && !basket && (
        <button type="button" class="sh-bag hm-btn hm-btn--brand" onClick={() => setBasket(true)}>
          {T.cart(pieces())}
        </button>
      )}
      {open && (
        <Stage
          shot={open}
          state={state}
          onClose={() => setOpen(null)}
          onCart={() => {
            setOpen(null);
            setBasket(true);
          }}
        />
      )}
      {basket && <Cart state={state} onState={setState} onClose={() => setBasket(false)} />}
    </div>
  );
}
