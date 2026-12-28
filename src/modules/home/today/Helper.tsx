import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { services } from '@/app/services';
import { asked, explore, likes as tagged } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { advise, LIKES, reply, understand, type Advice, type Answers, type Like } from '@/core/listings/advise';
import { suggest } from '@/core/listings/suggest';
import { rainy } from '@/core/weather/forecast';
import { Photo, Sheet } from '@/shared/listings/Card';
import { route, setPlan, setRoute, stayDays } from '@/shared/listings/route';
import { everything, rankingOf, type Item } from '@/shared/listings/show';
import type { HelperProps } from './HelperWindow';
import './helper.css';

const t = T.helper;

/**
 * A guide that asks: a short talk (first visit, budget, likes, company) and then what it recommends and why, to keep or
 * to turn into the days of the stay. It reasons on the device with the city's own list: no service, no cost.
 */
export function Helper({ dir, onClose, onDays }: HelperProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({ first: true, budget: 0, likes: [], family: false });
  const [said, setSaid] = useState<string[]>([]);
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState('');
  const [chat, setChat] = useState<readonly { words: string; found: Advice<Item>[]; lost: boolean }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }), [step, chat.length, asking]);

  const answer = (part: Partial<Answers>, words: string) => {
    setAnswers((a) => ({ ...a, ...part }));
    setSaid((s) => [...s, words]);
    setStep((s) => s + 1);
  };
  const write = (words: string) => {
    if (!words.trim()) return;
    const found = reply(pool(), understand(words, asked), tagged, explore.advice);
    setChat((c) => [...c, { words: words.trim(), found: found.length ? found : rankingOf('see').slice(0, 3).map((item) => ({ item, reasons: [] })), lost: !found.length }]);
    setText('');
  };
  const again = () => {
    setAsking(false);
    setChat([]);
    setStep(0);
    setSaid([]);
    setAnswers({ first: true, budget: 0, likes: [], family: false });
  };

  const days = stayDays(dir.now.today);
  const dated = () => everything(dir.listings, days[0]!, dir.now.moment).filter((i) => i.day && days.includes(i.day));
  const sights = () => everything([], days[0]!, dir.now.moment).filter((i) => !i.day && !i.meal && !i.listed);
  const pool = (): Item[] => [...sights(), ...rankingOf('eat'), ...dated()];
  const advice = step === 4 ? advise(pool(), answers, tagged, explore.advice) : [];
  const names = advice.map((a) => a.item.name);

  const build = async () => {
    const sky = await services.weather.forecast();
    const first = advice.map((a) => a.item);
    // the recommended ones go first; the rest of the ranking fills the hours they leave, within the same budget
    const rest = [...rankingOf('see'), ...rankingOf('eat'), ...pool()].filter((i) => !names.includes(i.name) && (!answers.budget || i.from <= answers.budget));
    const plan = suggest<Item>(
      [...first, ...rest],
      days.map((day) => ({ day, rainy: rainy(sky.find((s) => s.day === day)) })),
    );
    setRoute([...new Set([...route.value, ...names])]);
    setPlan(plan.flatMap((d) => d.stops.map((s) => ({ name: s.item.name, day: d.day, slot: s.slot }))));
    onDays();
  };

  const questions: { ask: string; options: ComponentChildren }[] = [
    {
      ask: t.first,
      options: t.firstOptions.map(([first, words]) => (
        <button key={words} type="button" onClick={() => answer({ first }, words)}>
          {words}
        </button>
      )),
    },
    {
      ask: t.budget,
      options: t.budgetOptions.map(([budget, words]) => (
        <button key={words} type="button" onClick={() => answer({ budget }, words)}>
          {words}
        </button>
      )),
    },
    {
      ask: t.likes,
      options: (
        <>
          {LIKES.map((l: Like) => {
            const on = answers.likes.includes(l);
            return (
              <button key={l} type="button" class={on ? 'is-on' : ''} aria-pressed={on} onClick={() => setAnswers((a) => ({ ...a, likes: on ? a.likes.filter((x) => x !== l) : [...a.likes, l] }))}>
                {t.likesOptions[l]}
              </button>
            );
          })}
          <button type="button" class="hp-done" disabled={!answers.likes.length} onClick={() => answer({}, answers.likes.map((l) => t.likesOptions[l]).join(', '))}>
            {t.done}
          </button>
        </>
      ),
    },
    {
      ask: t.family,
      options: t.familyOptions.map(([family, words]) => (
        <button key={words} type="button" onClick={() => answer({ family }, words)}>
          {words}
        </button>
      )),
    },
  ];

  const cards = (list: readonly Advice<Item>[]) => (
    <ul>
      {list.map(({ item, reasons }) => {
        const kept = route.value.includes(item.name);
        return (
          <li key={item.id}>
            <button type="button" onClick={() => dir.open(item)}>
              <Photo item={item} />
              <span>
                <strong>{item.name}</strong>
                <small>{[...reasons.map((r) => t.reasons[r]), item.from > 0 ? T.deck.from(item.from) : ''].filter(Boolean).join(' · ')}</small>
              </span>
            </button>
            <button type="button" class={kept ? 'is-on' : ''} aria-pressed={kept} onClick={() => dir.keep(item)}>
              {kept ? t.added : t.add}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <Sheet label={t.name} onClose={onClose} cls="hp">
      <h2>{t.name}</h2>
      <div class="hp-talk" aria-live="polite">
        <p class="hp-guide">{t.hello}</p>
        {chat.map((c, i) => (
          <div key={i} class="hp-turn">
            <p class="hp-me">{c.words}</p>
            {c.lost && <p class="hp-guide">{t.lost}</p>}
            {cards(c.found)}
          </div>
        ))}
        {!asking && (
          <div class="hp-options">
            {t.tries.map((words) => (
              <button key={words} type="button" onClick={() => write(words)}>
                {words}
              </button>
            ))}
            <button type="button" class="hp-done" onClick={() => setAsking(true)}>
              {t.ask}
            </button>
          </div>
        )}
        {asking && questions.slice(0, step + 1).map((q, i) => (
          <div key={q.ask} class="hp-turn">
            <p class="hp-guide">{q.ask}</p>
            {i < step ? <p class="hp-me">{said[i]}</p> : <div class="hp-options">{q.options}</div>}
          </div>
        ))}
        {step === 4 && (
          <div class="hp-turn">
            <p class="hp-guide">{advice.length ? t.result : t.none}</p>
            {cards(advice)}
            <div class="hm-actions">
              {advice.length > 0 && (
                <button type="button" class="hm-btn hm-btn--brand" onClick={build}>
                  {t.build}
                </button>
              )}
              <button type="button" class="hm-btn hm-btn--ghost" onClick={again}>
                {t.again}
              </button>
            </div>
          </div>
        )}
        <div ref={end} />
      </div>
      <form
        class="hp-write"
        onSubmit={(e) => {
          e.preventDefault();
          write(text);
        }}
      >
        <input type="text" enterkeyhint="send" autocomplete="off" aria-label={t.write} placeholder={t.example} value={text} onInput={(e) => setText(e.currentTarget.value)} />
        <button type="submit" class="notch">
          {t.send}
        </button>
      </form>
    </Sheet>
  );
}
