import { useState } from 'preact/hooks';
import { explore } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import type { Moment } from '@/core/events/calendar';
import { HOURS } from '@/core/listings/route';
import { monthCells, shiftMonth, span, stay } from '@/core/listings/week';
import { hours, setHours } from '@/shared/listings/route';
import { Title } from '@/shared/brand/Chrome';

const t = T.dates;

/** "When are you coming?": how many days, or the two days tapped on a month. */
export function Dates({ today, from, to, onDone, onGuide }: { today: string; from: string; to: string; onDone: (from: string, to: string) => void; onGuide: () => void }) {
  const [range, setRange] = useState<{ from: string; to: string }>(() => ({ from: from >= today ? from : today, to: to >= today ? to : stay(today, explore.stay).at(-1)! }));
  /** The next tap on the month is the day of leaving. */
  const [leaving, setLeaving] = useState(false);
  const [month, setMonth] = useState(range.from);
  const [when, setWhen] = useState(() => hours.value);
  const count = range.to ? span(range.from, range.to, explore.stay, explore.maxStay).length : 1;

  const tap = (day: string) => {
    if (leaving && day >= range.from) {
      setRange({ from: range.from, to: span(range.from, day, explore.stay, explore.maxStay).at(-1)! });
      setLeaving(false);
    } else {
      setRange({ from: day, to: day });
      setLeaving(true);
    }
  };
  const lasting = (n: number) => {
    setRange((r) => ({ from: r.from, to: stay(r.from, n || explore.stay).at(-1)! }));
    setLeaving(false);
  };

  return (
    <div class="dt">
      <header>
        <h2 class="hm-title">
          <Title a={t.title} b={t.accent} />
        </h2>
        <p>{t.text}</p>
      </header>
      <div class="dt-lengths">
        {t.lengths.map(([n, words]) => (
          <button key={words} type="button" class={`notch${n && n === count && !leaving ? ' is-on' : ''}`} onClick={() => lasting(n)}>
            {words}
          </button>
        ))}
      </div>
      <div class="dt-month notch">
        <header>
          <button type="button" aria-label={t.previous} disabled={month.slice(0, 7) <= today.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, -1))}>
            ‹
          </button>
          <strong>
            {t.months[Number(month.slice(5, 7)) - 1]} {month.slice(0, 4)}
          </strong>
          <button type="button" aria-label={t.next} onClick={() => setMonth(shiftMonth(month, 1))}>
            ›
          </button>
        </header>
        <p>{t.calendar}</p>
        <div class="dt-grid">
          {t.initials.map((d, i) => (
            <b key={i}>{d}</b>
          ))}
          {monthCells(month).map((day, i) =>
            day ? (
              <button key={day} type="button" disabled={day < today} class={day === range.from || day === range.to ? 'is-end' : day > range.from && day < range.to ? 'is-in' : ''} aria-pressed={day >= range.from && day <= range.to} onClick={() => tap(day)}>
                {Number(day.slice(8))}
              </button>
            ) : (
              <i key={i} />
            ),
          )}
        </div>
      </div>
      {(['arrive', 'leave'] as const).map((part) => (
        <div key={part} class="dt-when" role="group" aria-label={part === 'arrive' ? t.arrives : t.leaves}>
          <b>{part === 'arrive' ? t.arrives : t.leaves}</b>
          {HOURS.map((h: Moment) => (
            <button key={h} type="button" aria-pressed={when[part] === h} onClick={() => setWhen((w) => ({ ...w, [part]: h }))}>
              {T.when[h]}
            </button>
          ))}
        </div>
      ))}
      <p class="dt-count">{T.plan.days(count)}</p>
      <button type="button" class="hm-btn hm-btn--brand" onClick={() => (setHours(when), onDone(range.from, range.to))}>
        {t.build}
      </button>
      <button type="button" class="dt-guide" onClick={onGuide}>
        {t.guide}
      </button>
    </div>
  );
}
