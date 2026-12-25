import { useState } from 'preact/hooks';
import { exploreText as T } from '@/config/strings/explore';
import { dayPlan, HOURS } from '@/core/listings/route';
import { autoWeek, cost, dayOf, NOTE_MAX, shut, weekday } from '@/core/listings/week';
import { Title } from '@/shared/brand/Chrome';
import { Photo, Sheet } from '@/shared/listings/Card';
import { Icon } from '@/shared/listings/Icon';
import { chatUrl, stayDays } from '@/shared/listings/MyList';
import { days as chosen, hours, notes, setDay, setHour, setNotes, setStart, setWeek } from '@/shared/listings/route';
import { longDay, routeOf } from '@/shared/listings/send';
import { mapUrl, type Item } from '@/shared/listings/show';
import './planner.css';

const w = T.week;

/**
 * The visitor's week: what was kept, on its day and at its hour. A stop is moved by touching it (day and hour are chosen
 * below) or, with a mouse, by dragging it onto a day. It can also arrange itself, takes notes, says what each day costs
 * and which places are closed, and goes out to the map, day by day, or whole to a chat.
 */
export function Planner({ stops, today, onRemove, onOpen, onClose }: { stops: Item[]; today: string; onRemove: (item: Item) => void; onOpen: (item: Item) => void; onClose: () => void }) {
  const week = stayDays();
  const [picked, setPicked] = useState(week[0]!);
  /** The day in view on a phone, and the one the notes go to. */
  const at = picked && !week.includes(picked) ? week[0]! : picked;
  const [moving, setMoving] = useState('');
  const [over, setOver] = useState<string | null>(null);
  const [text, setText] = useState('');

  const on = (day: string) => stops.filter((s) => dayOf(s, chosen.value, week) === day);
  const said = (day: string) => notes.value.filter((n) => (week.includes(n.day) ? n.day : '') === day);
  const loose = on('');
  const item = stops.find((s) => s.name === moving);
  const itemDay = item ? dayOf(item, chosen.value, week) : '';
  const total = cost(stops);

  const dropOn = (day: string) => ({
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setOver(day);
    },
    onDragLeave: (e: DragEvent) => !(e.currentTarget as Element).contains(e.relatedTarget as Node | null) && setOver(null),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setOver(null);
      const name = e.dataTransfer?.getData('text/plain');
      if (stops.some((s) => s.name === name && !s.day)) setDay(name!, day);
    },
  });

  const stop = (s: Item, slot?: string) => (
    <li key={s.id}>
      <button type="button" class={`pl-stop${moving === s.name ? ' is-on' : ''}`} aria-expanded={moving === s.name} draggable={!s.day} onDragStart={(e) => e.dataTransfer?.setData('text/plain', s.name)} onClick={() => setMoving(moving === s.name ? '' : s.name)}>
        <Photo item={s} />
        <span>
          {slot && <small>{slot}</small>}
          <strong>{s.name}</strong>
          {s.from > 0 && <small>{w.cost(s.from)}</small>}
          {shut(s, dayOf(s, chosen.value, week)) && <em>{w.closed}</em>}
        </span>
      </button>
    </li>
  );
  const note = (n: { id: string; text: string }) => (
    <li key={n.id} class="pl-note">
      <Icon id="note" />
      <span>{n.text}</span>
      <button type="button" aria-label={w.dropNote(n.text)} onClick={() => setNotes(notes.value.filter((o) => o.id !== n.id))}>
        <Icon id="skip" />
      </button>
    </li>
  );

  const add = (e: Event) => {
    e.preventDefault();
    if (!text.trim()) return;
    setNotes([...notes.value, { id: crypto.randomUUID(), text: text.trim(), day: at }]);
    setText('');
  };

  return (
    <Sheet label={w.name} onClose={onClose} cls="pl">
      <header class="pl-head">
        <h2>
          <Title a={w.title} b={w.accent} />
        </h2>
        {stops.length > 0 && <p>{w.text}</p>}
        <div class="pl-tools">
          <label class="notch">
            {w.start}
            <input type="date" min={today} value={week[0]} onChange={(e) => setStart(e.currentTarget.value > today ? e.currentTarget.value : '')} />
          </label>
          <button type="button" class="notch pl-auto" disabled={!stops.length} onClick={() => setWeek(autoWeek(stops, week))}>
            <Icon id="check" /> {w.auto}
          </button>
          {stops.some((s) => !s.day && on('').length < stops.length && chosen.value[s.name]) && (
            <button type="button" class="pl-link" onClick={() => setWeek({ days: {}, hours: {} })}>
              {w.clear}
            </button>
          )}
        </div>
      </header>

      <div class="pl-body">
        {!stops.length && <p class="pl-empty">{w.empty}</p>}
        {(stops.length > 0 || said('').length > 0) && (
          <section class={`pl-loose${over === '' ? ' is-over' : ''}`} {...dropOn('')}>
            <h3>
              {w.loose} {loose.length > 0 && <span>{loose.length}</span>}
            </h3>
            {loose.length || said('').length ? (
              <ul>
                {loose.map((s) => stop(s))}
                {said('').map(note)}
              </ul>
            ) : (
              <p>{w.looseNone}</p>
            )}
          </section>
        )}

        <div class="pl-tabs" role="group" aria-label={w.which}>
          {week.map((day) => (
            <button key={day} type="button" class={day === at ? 'is-on' : ''} aria-pressed={day === at} onClick={() => setPicked(day)}>
              {w.short[weekday(day)]}
              <b>{Number(day.slice(8))}</b>
              {on(day).length + said(day).length > 0 && <i />}
            </button>
          ))}
        </div>

        <div class="pl-week">
          {week.map((day) => {
            const here = on(day);
            const plan = dayPlan(here, hours.value);
            const map = routeOf(plan.flatMap((p) => p.stops));
            return (
              <section key={day} class={`pl-day${day === at ? ' is-on' : ''}${over === day ? ' is-over' : ''}`} {...dropOn(day)}>
                <h3>
                  <button type="button" aria-pressed={day === at} onClick={() => setPicked(day)}>
                    {w.days[weekday(day)]}
                    <b>{Number(day.slice(8))}</b>
                  </button>
                </h3>
                {here.length || said(day).length ? (
                  <ul>
                    {plan.flatMap((p) => p.stops.map((s) => stop(s, w.slots[p.slot])))}
                    {said(day).map(note)}
                  </ul>
                ) : (
                  <p>{over === day ? w.drop : w.emptyDay}</p>
                )}
                {here.length > 0 && (
                  <footer>
                    {cost(here) > 0 && <span>{w.cost(cost(here))}</span>}
                    {map && (
                      <a href={map} target="_blank" rel="noopener">
                        <Icon id="pin" /> {w.map}
                      </a>
                    )}
                  </footer>
                )}
              </section>
            );
          })}
        </div>
      </div>

      <div class="pl-foot">
        {item ? (
          <section class="pl-move" aria-label={item.name}>
            <h3>{item.name}</h3>
            {item.day ? (
              <p>{w.dated}</p>
            ) : (
              <>
                <div class="ls-choice" role="group" aria-label={w.which}>
                  {week.map((day) => (
                    <button key={day} type="button" class={`${day === itemDay ? 'is-on' : ''}${shut(item, day) ? ' is-shut' : ''}`} aria-pressed={day === itemDay} title={shut(item, day) ? w.closed : undefined} onClick={() => (setDay(item.name, day), setPicked(day))}>
                      {w.short[weekday(day)]} {Number(day.slice(8))}
                    </button>
                  ))}
                  <button type="button" class={itemDay ? '' : 'is-on'} aria-pressed={!itemDay} onClick={() => setDay(item.name, '')}>
                    {w.noDay}
                  </button>
                </div>
                {!item.trip && (
                  <div class="ls-choice" role="group" aria-label={w.hour}>
                    {HOURS.map((h) => {
                      const now = dayPlan(on(itemDay), hours.value).find((p) => p.stops.includes(item))?.slot === h;
                      return (
                        <button key={h} type="button" class={now ? 'is-on' : ''} aria-pressed={now} onClick={() => setHour(item.name, h)}>
                          {T.when[h]}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
            <div class="pl-move__links">
              <a href={mapUrl(item.query || item.name)} target="_blank" rel="noopener">
                {w.there}
              </a>
              <button type="button" onClick={() => onOpen(item)}>
                {w.more}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoving('');
                  onRemove(item);
                }}
              >
                {w.remove}
              </button>
            </div>
            <button type="button" class="pl-move__close" aria-label={T.card.close} onClick={() => setMoving('')}>
              <Icon id="skip" />
            </button>
          </section>
        ) : (
          <>
            <form class="pl-write" onSubmit={add}>
              <label>
                {w.noteFor(longDay(at))}
                <input type="text" maxLength={NOTE_MAX} placeholder={w.note} value={text} onInput={(e) => setText(e.currentTarget.value)} />
              </label>
              <button type="submit" class="notch" disabled={!text.trim()}>
                {w.addNote}
              </button>
            </form>
            <div class="pl-send">
              {total > 0 && <p>{w.total(total)}</p>}
              <a class={`ls-go ls-go--main notch${stops.length || notes.value.length ? '' : ' is-off'}`} href={chatUrl(stops)} target="_blank" rel="noopener">
                <Icon id="send" /> {w.send}
              </a>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
