import { useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { home } from '@/config/home';
import { housesText } from '@/config/strings/houses';
import { site } from '@/config/strings/site';
import { explore } from '@/config/explore';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Quote } from '@/shared/brand/Quote';
import { Portal } from '@/shared/brand/Portal';
import { Relief } from '@/shared/brand/Relief';
import { Ask, Choice } from '@/shared/listings/Fields';
import { mapUrl } from '@/shared/listings/show';
import './school.css';

const T = housesText.school;

/** The school's own page: who they are, a taste of the language, and a course put together by the student. */
export function SchoolModule() {
  usePageTitle(T.page);
  const place = site.footer.places.find((p) => p.name === T.name)!;
  return (
    <div class="hm sc">
      <Header current="/school" />
      <main>
        <section class="sc-hero">
          <div class="hm-wrap">
            <div>
              <p class="sc-name">{T.name}</p>
              <h1>
                <Title a={T.title} b={T.accent} />
              </h1>
              <p>{T.lead}</p>
              <div class="hm-actions">
                <a class="hm-btn hm-btn--brand" href="#curso">
                  {T.plan}
                </a>
                {home.links.school && (
                  <a class="hm-btn hm-btn--ghost" href={home.links.school} target="_blank" rel="noopener">
                    {T.site}
                  </a>
                )}
              </div>
            </div>
            <Portal stone="clasico">
              <img src={assets.guide.window} alt={T.photo} />
            </Portal>
          </div>
          <dl class="hm-wrap sc-figures">
            {T.facts.map((f) => (
              <div key={f.label}>
                <dt>
                  <span class="hm-sr">{f.value}</span>
                  <Relief text={f.value} cls="hm-relief" />
                </dt>
                <dd>{f.label}</dd>
              </div>
            ))}
          </dl>
        </section>
        <Words />
        <Course />
        <section class="sc-end">
          <div class="hm-wrap">
            <Quote {...T.quote} />
            <a href={mapUrl(place.query)} target="_blank" rel="noopener">
              {place.address}
            </a>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

/** Words of the place: each card turns over to tell what it means. */
function Words() {
  const w = T.words;
  const [open, setOpen] = useState<string[]>([]);
  return (
    <section class="hm-section sc-words">
      <div class="hm-wrap">
        <h2 class="hm-title">
          <Title a={w.title} b={w.accent} />
        </h2>
        <p>{w.text}</p>
        <ul>
          {w.items.map((i) => {
            const on = open.includes(i.word);
            return (
              <li key={i.word}>
                <button type="button" class={on ? 'is-on' : ''} aria-expanded={on} onClick={() => setOpen(on ? open.filter((x) => x !== i.word) : [...open, i.word])}>
                  <strong>{i.word}</strong>
                  <span aria-hidden={!on}>
                    <b lang="en">{i.en}</b>
                    {i.text}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** Level, weeks and where to sleep, turned into a message for the school. */
function Course() {
  const c = T.course;
  const [level, setLevel] = useState<string>(c.levels[0]);
  const [weeks, setWeeks] = useState<string>(c.weekOptions[1]);
  const [house, setHouse] = useState<string>(c.homes[0]);
  const [arrival, setArrival] = useState('');
  const text = [c.hello, `${c.level}: ${level}`, `${c.weeks}: ${weeks}`, `${c.home}: ${house}`, arrival && `${c.arrival}: ${arrival}`].filter(Boolean).join('\n');
  const pairs = (list: readonly string[]) => list.map((v) => [v, v] as const);
  return (
    <section class="hm-section sc-course" id="curso">
      <div class="hm-wrap">
        <div>
          <h2 class="hm-title">
            <Title a={c.title} b={c.accent} />
          </h2>
          <p>{c.text}</p>
        </div>
        <div class="sc-form">
          <div class="ls-field">
            <span>{c.level}</span>
            <Choice label={c.level} options={pairs(c.levels)} value={level} onPick={setLevel} />
          </div>
          <div class="ls-field">
            <span>{c.weeks}</span>
            <Choice label={c.weeks} options={pairs(c.weekOptions)} value={weeks} onPick={setWeeks} />
          </div>
          <div class="ls-field">
            <span>{c.home}</span>
            <Choice label={c.home} options={pairs(c.homes)} value={house} onPick={setHouse} />
            {house === c.homes[1] && (
              <p class="ls-note">
                {c.note} <a href="/lodging">{c.rooms}</a>
              </p>
            )}
          </div>
          <Ask label={c.arrival} optional>
            <input type="date" value={arrival} onInput={(e) => setArrival(e.currentTarget.value)} />
          </Ask>
          <a class="hm-btn hm-btn--brand" href={`${explore.chat}${home.links.whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener">
            {c.send}
          </a>
        </div>
      </div>
    </section>
  );
}
