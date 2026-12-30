import { useState } from 'preact/hooks';
import { services } from '@/app/services';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { catalogue, GROUPS } from '@/config/shop';
import { shopText as T } from '@/config/strings/shop';
import { cityNow } from '@/core/events/calendar';
import { formatUsd } from '@/core/lodging/quote';
import { free, reserve, type OfficeState, type Product } from '@/core/office/office';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Sheet } from '@/shared/listings/Card';
import './shop.css';

type Entry = (typeof catalogue)[number];
type Group = (typeof GROUPS)[number] | 'all';

const price = (p: Product) => (p.price ? formatUsd(p.price, T.currency) : T.ask);

/** What can be said of how many there are, without making anything up. */
function stockOf(state: OfficeState, p: Product, size: string): string {
  const n = free(state, p.id, size);
  return n === null ? T.unknown : n === 0 ? T.out : n <= 3 ? T.left(n) : T.in;
}

/** Seconds each column takes to go once round: not the same, so they never move as one. */
const PACE = [34, 46, 40, 52];
/** Pictures a column holds at least, so it is taller than the wall. */
const TALL = 5;

interface Shot {
  entry: Entry;
  photo: number;
}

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
                      <button key={`${turn}-${i}`} type="button" class={`sh-shot${turn ? ' is-copy' : ''}`} aria-hidden={copy || at > 0} tabIndex={copy || at > 0 ? -1 : 0} aria-label={T.view(name)} onClick={() => setOpen({ entry, photo })}>
                        <img src={entry.photos[photo]} alt="" />
                        <span>
                          <strong>{name}</strong>
                          <small>{price(p)}</small>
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
      {open && <Thing entry={open.entry} first={open.photo} state={state} onState={setState} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Thing({ entry, first, state, onState, onClose }: { entry: Entry; first: number; state: OfficeState; onState: (s: OfficeState) => void; onClose: () => void }) {
  const p = state.products.find((x) => x.id === entry.id)!;
  const [name, line] = T.products[entry.id];
  const [photo, setPhoto] = useState(first);
  const [size, setSize] = useState(p.sizes[0]!);
  const [step, setStep] = useState<'see' | 'form' | 'done'>('see');
  const [who, setWho] = useState({ name: '', phone: '' });
  const [wrong, setWrong] = useState('');
  const out = free(state, p.id, size) === 0;

  const send = (e: Event) => {
    e.preventDefault();
    if (!who.name.trim() || who.phone.replace(/\D/g, '').length < 8) return setWrong(T.missing);
    const at = cityNow(Date.now(), CITY_UTC_OFFSET).today;
    // read again: somebody may have taken it meanwhile
    const next = reserve(services.office.read(), { id: crypto.randomUUID(), product: p.id, size, qty: 1, name: who.name.trim(), phone: who.phone, at, status: 'waiting' });
    if (!next) return setWrong(T.gone);
    services.office.write(next);
    onState(next);
    setStep('done');
  };

  return (
    <Sheet label={name!} onClose={onClose} cls="sh-thing">
      <div class="sh-view">
        <img key={photo} src={entry.photos[photo]} alt={name} />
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
      <div class="sh-info">
        <h2>{name}</h2>
        <p>{line}</p>
        <p class="sh-price">{price(p)}</p>
        {p.sizes.length > 1 && (
          <div class="sh-sizes" role="group" aria-label={T.size}>
            {p.sizes.map((z) => (
              <button key={z} type="button" aria-pressed={z === size} disabled={free(state, p.id, z) === 0} onClick={() => setSize(z)}>
                {z}
              </button>
            ))}
          </div>
        )}
        <p class="sh-stock" role="status">
          {stockOf(state, p, size)}
        </p>
        {step === 'see' && (
          <button type="button" class="hm-btn hm-btn--brand" disabled={out} onClick={() => setStep('form')}>
            {out ? T.out : T.keep}
          </button>
        )}
        {step === 'form' && (
          <form class="sh-form" noValidate onSubmit={send}>
            <label>
              {T.name}
              <input type="text" autocomplete="name" maxLength={60} value={who.name} onInput={(e) => {
                const name = e.currentTarget.value;
                setWho((w) => ({ ...w, name }));
              }} />
            </label>
            <label>
              {T.phone}
              <input type="tel" autocomplete="tel" maxLength={20} value={who.phone} onInput={(e) => {
                const phone = e.currentTarget.value;
                setWho((w) => ({ ...w, phone }));
              }} />
            </label>
            {wrong && (
              <p role="alert" class="sh-wrong">
                {wrong}
              </p>
            )}
            <button type="submit" class="hm-btn hm-btn--brand">
              {T.confirm}
            </button>
            <small>{T.test}</small>
          </form>
        )}
        {step === 'done' && (
          <div class="sh-done" role="status">
            <strong>{T.done(name!)}</strong>
            <span>{T.doneText}</span>
            <button type="button" class="hm-btn hm-btn--ghost" onClick={(e) => e.currentTarget.closest('dialog')!.close()}>
              {T.more}
            </button>
          </div>
        )}
      </div>
    </Sheet>
  );
}
