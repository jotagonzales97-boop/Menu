import { useState } from 'preact/hooks';
import { home } from '@/config/home';
import { exploreText as T } from '@/config/strings/explore';
import { weather } from '@/config/weather';
import { trail } from '@/core/home/trail';
import { drop, freeSlot, put, slotAt } from '@/core/listings/itinerary';
import { HOURS } from '@/core/listings/route';
import type { IdeaSlot } from '@/core/listings/suggest';
import { cost, shut } from '@/core/listings/week';
import { Bound } from '@/shared/brand/Bound';
import { Portal } from '@/shared/brand/Portal';
import { Photo, Sheet } from '@/shared/listings/Card';
import { Icon } from '@/shared/listings/Icon';
import { routeOf } from '@/shared/listings/maps';
import { end, plan as saved, route, setDates, setPlan, start } from '@/shared/listings/route';
import type { Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';
import { GoButton } from '@/shared/listings/Way';
import { useSeen } from '../useSeen';
import { Dates } from './Dates';
import { shortDay as short, Went } from './Went';
import { useTrip, type Stop } from './useTrip';
import './trip.css';

const t = T.plan;
const prints = trail(home.trail);

/** The parts of a day, and the sky of each: from the white of the morning to the black of the night. */
type Block = 'dated' | (typeof HOURS)[number];
const BLOCKS: readonly Block[] = ['dated', ...HOURS];
const tones: Record<Block, string> = { dated: 'blush', morning: 'white', noon: 'blush', afternoon: 'brand', night: 'black' };
/** A trip takes the day: it stands where the day begins. */
const blockOf = (slot: IdeaSlot): Block => (slot === 'trip' ? 'morning' : slot);

/**
 * "My trip": first the dates, then a timetable for each day. It holds what the visitor put there (places of the city or
 * things of their own, such as seeing family); each free part offers a suggestion, and a day that has come asks how it
 * went.
 */
export function Trip({ dir, onGuide }: { dir: ReturnType<typeof useDirectory>; onGuide: () => void }) {
  const { now, open, go } = dir;
  const trip = useTrip(dir);
  const { week, pool, things, current, stopsOn, weatherOn } = trip;
  const [at, setAt] = useState(() => Math.max(0, week.indexOf(now.today)));
  const [dating, setDating] = useState(() => !saved.value && (!end.value || end.value < now.today));
  const [adding, setAdding] = useState<Block | ''>('');
  const [editing, setEditing] = useState('');
  const [own, setOwn] = useState({ name: '', time: '' });
  /** Suggestions answered with "another". */
  const [turnedDown, setTurnedDown] = useState<ReadonlySet<string>>(new Set());

  const shown = Math.min(at, week.length - 1);
  const day = week[shown]!;
  const forecast = weatherOn(day);
  const stops = stopsOn(day);
  const offered = trip.suggestions(turnedDown)[shown]?.stops ?? [];

  const inBlock = (block: Block) => stops.filter((s) => blockOf(s.slot) === block);
  const offerFor = (block: Block): { item: Item; slot: IdeaSlot } | undefined =>
    inBlock(block).length || !trip.there(day, block) || stops.some((s) => s.slot === 'trip' && block !== 'night') ? undefined : offered.find((o) => blockOf(o.slot) === block);
  const blocks = BLOCKS.filter((b) => (b === 'dated' ? inBlock(b).length || offerFor(b) : inBlock(b).length || trip.there(day, b)));

  const place = (name: string, to: string, slot: IdeaSlot) => {
    const item = things.get(name);
    if (item?.day && item.day !== to) return;
    setPlan(put(current, name, to, slot));
    setAt(week.indexOf(to));
    setAdding('');
    setEditing('');
  };
  const slotFor = (item: Item, block: Block): IdeaSlot => (item.day ? 'dated' : item.trip ? 'trip' : block === 'dated' ? freeSlot(item, stops) : block);
  const addOwn = (block: Block) => {
    const written = own.name.trim();
    if (!written) return;
    let name = written;
    for (let n = 2; current.some((p) => p.name === name) || things.has(name); n++) name = `${written} (${n})`;
    const slot = own.time ? slotAt(own.time) : block === 'dated' ? 'morning' : block;
    setPlan([...current, { name, day, slot, own: true, ...(own.time && { time: own.time }) }]);
    setOwn({ name: '', time: '' });
    setAdding('');
  };
  const useAll = () => setPlan([...current, ...blocks.flatMap((b) => offerFor(b) ?? []).map((o) => ({ name: o.item.name, day, slot: o.slot }))]);

  const line = useSeen<HTMLOListElement>({ share: 0.1, key: `${dating}${day}${stops.map((s) => s.name).join()}` });
  const places = stops.flatMap((s) => s.item ?? []);
  const map = routeOf(places);
  const total = cost(places);
  const price = (item: Item) => (item.from > 0 ? T.deck.from(item.from) : item.free ? T.free : '');
  const label = (block: Block) => t.slots[block];

  const card = (s: Stop, n: number) => {
    const item = s.item;
    return (
      <div key={s.name} class={`pn-card${item ? '' : ' pn-card--own'}`}>
        {item && (
          <button type="button" class="pn-card__photo" aria-label={s.name} onClick={() => open(item)}>
            <Portal stone={home.day[(shown + n) % home.day.length]!.stone} lazy>
              <Photo item={item} />
            </Portal>
          </button>
        )}
        <div class="pn-card__words">
          <p>
            {s.time ? `${s.time} · ` : ''}
            {s.slot === 'trip' ? t.slots.trip : item ? item.kind : t.ownKind}
          </p>
          <h4>{s.name}</h4>
          {item && price(item) && <em>{price(item)}</em>}
          {item && shut(item, day) && <strong>{T.week.closed}</strong>}
        </div>
        <div class="pn-card__go">
          {item?.query && <GoButton place={item} onGo={() => go(item)} />}
          <button type="button" class="pn-btn" aria-expanded={editing === s.name} aria-label={t.changeOne(s.name)} onClick={() => setEditing(editing === s.name ? '' : s.name)}>
            <Icon id="turn" /> {t.change}
          </button>
        </div>
        {day <= now.today && <Went stop={s} trip={trip} />}
        {editing === s.name && (
          <div class="pn-edit notch">
            {item?.day ? (
              <p>{t.fixed}</p>
            ) : (
              <>
                {week.length > 1 && (
                  <div role="group" aria-label={t.toDay}>
                    <span>{t.toDay}</span>
                    {week.map(
                      (d, i) =>
                        d !== day && (
                          <button key={d} type="button" title={short(d)} onClick={() => place(s.name, d, s.slot)}>
                            {t.day(i + 1)}
                          </button>
                        ),
                    )}
                  </div>
                )}
                {!item?.trip && (
                  <div role="group" aria-label={t.toHour}>
                    <span>{t.toHour}</span>
                    {HOURS.map((h) => (
                      <button key={h} type="button" class={h === s.slot ? 'is-on' : ''} aria-pressed={h === s.slot} onClick={() => place(s.name, day, h)}>
                        {T.when[h]}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            <div>
              <button type="button" onClick={() => (setPlan(drop(current, s.name)), setEditing(''))}>
                {t.remove}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (dating) {
    return (
      <Dates
        today={now.today}
        from={start.value}
        to={end.value}
        onGuide={onGuide}
        onDone={(from, to) => {
          setDates(from, to);
          if (!saved.value) setPlan([]);
          setAt(0);
          setDating(false);
        }}
      />
    );
  }

  const listed = (list: readonly Item[]) => list.filter((i) => !trip.planned.has(i.name) && (!i.day || i.day === day));
  const fits = (i: Item) => !adding || adding === 'dated' || !i.moments.length || i.moments.includes(adding);
  const mineToAdd = listed(route.value.flatMap((n) => things.get(n) ?? []));
  const extra = [
    [t.mine, mineToAdd],
    [t.ideas, listed(pool.filter((i) => !route.value.includes(i.name) && (i.day || i.trip || fits(i))))],
  ] as const;

  return (
    <div class="pn">
      <div class="pn-head">
        <div class="hm-wrap">
          <header class="pn-top">
            <p>
              <strong>{t.days(week.length)}</strong>
              <span>
                {short(week[0]!)} – {short(week[week.length - 1]!)}
              </span>
            </p>
            <button type="button" onClick={() => setDating(true)}>
              {t.change_dates}
            </button>
          </header>

          <div class="pn-days" role="group" aria-label={t.days(week.length)}>
            {week.map((d, i) => {
              const w = weatherOn(d);
              const count = stopsOn(d).length;
              return (
                <button key={d} type="button" class={`notch${i === shown ? ' is-on' : ''}`} aria-pressed={i === shown} onClick={() => (setAt(i), setEditing(''))}>
                  <strong>{t.day(i + 1)}</strong>
                  <small>{short(d)}</small>
                  <span>
                    {w && (
                      <>
                        <Icon id={w.sky} /> {w.max}°
                      </>
                    )}
                  </span>
                  <em>{count ? t.stops(count) : t.open}</em>
                </button>
              );
            })}
          </div>

          <p class="pn-sky" role="status">
            {forecast ? (
              <>
                <Icon id={forecast.sky} />
                <strong>
                  {t.sky[forecast.sky]}, {forecast.min === forecast.max ? `${forecast.max}°` : `${forecast.min}° / ${forecast.max}°`}.
                </strong>{' '}
                {trip.days[shown]!.rainy ? t.wet : t.dry}
              </>
            ) : (
              t.unknown
            )}
          </p>
          {blocks.some((b) => offerFor(b)) && (
            <button type="button" class="hm-btn hm-btn--ghost" onClick={useAll}>
              {t.acceptAll}
            </button>
          )}
        </div>
      </div>

      <ol class="pn-line" key={day} ref={line}>
        {blocks.map((block, i) => {
          const offer = offerFor(block);
          return (
            <li key={block} class="pn-block" data-seen data-tone={tones[block]} data-from={i ? tones[blocks[i - 1]!] : 'white'}>
              <div class="pn-block__trail" aria-hidden="true">
                {prints.map((p, n) => (
                  <i key={n} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, '--scene-x': p.x, rotate: `${p.turn}deg`, '--scene-step': n }}>
                    <Bound />
                  </i>
                ))}
              </div>
              <div class="pn-block__body">
                <h3>{label(block)}</h3>
                {inBlock(block).map(card)}
                {offer && (
                  <div class="pn-offer notch">
                    <button type="button" class="pn-offer__what" onClick={() => open(offer.item)}>
                      <Photo item={offer.item} />
                      <span>
                        <small>{t.suggest}</small>
                        <b>{offer.item.name}</b>
                        <small>{[offer.item.kind, price(offer.item)].filter(Boolean).join(' · ')}</small>
                      </span>
                    </button>
                    <button type="button" class="pn-btn pn-btn--yes" onClick={() => place(offer.item.name, day, offer.slot)}>
                      <Icon id="check" /> {t.accept}
                    </button>
                    <button type="button" class="pn-btn" onClick={() => setTurnedDown((v) => new Set([...v, offer.item.name]))}>
                      {t.otherOne}
                    </button>
                  </div>
                )}
                <button type="button" class="pn-add-here notch" aria-haspopup="dialog" onClick={() => setAdding(block)}>
                  <Icon id="plus" /> {block === 'dated' ? t.add : t.addAt(label(block))}
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      {/* on the last day, what is left is a reason to stay */}
      {shown === week.length - 1 && day <= now.today && trip.waiting.length > 0 && (
        <p class="pn-left">
          {T.went.left(trip.waiting.length)}
          <a class="hm-btn hm-btn--brand" href="/lodging">
            {T.went.stay}
          </a>
        </p>
      )}

      {/* the day ends in the black the house begins in */}
      <div class="pn-end" data-from={blocks.length ? tones[blocks[blocks.length - 1]!] : 'white'}>
        <div class="hm-wrap">
          {total > 0 && <p>{t.cost(total)}</p>}
          {map && (
            <a class="hm-btn hm-btn--brand" href={map} target="_blank" rel="noopener">
              {t.route}
            </a>
          )}
          <a class="pn-credit" href={weather.credit} target="_blank" rel="noopener">
            {t.credit}
          </a>
        </div>
      </div>
      {adding && (
        <Sheet label={t.add} onClose={() => setAdding('')} cls="pn-add">
          <h2>{adding === 'dated' ? t.add : t.addAt(label(adding))}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addOwn(adding);
            }}
          >
            <label>
              {t.ownTitle}
              <input type="text" maxLength={60} placeholder={t.ownHint} value={own.name} onInput={(e) => setOwn((v) => ({ ...v, name: e.currentTarget.value }))} />
            </label>
            <label>
              {t.ownTime}
              <input type="time" value={own.time} onInput={(e) => setOwn((v) => ({ ...v, time: e.currentTarget.value }))} />
            </label>
            <button type="submit" class="pn-btn pn-btn--yes" disabled={!own.name.trim()}>
              {t.ownAdd}
            </button>
          </form>
          {extra.map(
            ([title, list]) =>
              list.length > 0 && (
                <section key={title}>
                  <h3>{title}</h3>
                  {list.map((i) => (
                    <button key={i.id} type="button" onClick={() => place(i.name, day, slotFor(i, adding))}>
                      <Photo item={i} />
                      <b>{i.name}</b>
                    </button>
                  ))}
                </section>
              ),
          )}
        </Sheet>
      )}
    </div>
  );
}
