import { assets } from '@/config/assets';
import { home } from '@/config/home';
import { site as T } from '@/config/strings/site';
import { Title } from '@/shared/brand/Chrome';
import { Relief } from '@/shared/brand/Relief';
import { Sleeper } from './Sleeper';

/** A link that is not known yet leads to the contact part of the page. */
const known = (url: string) => (url ? { href: url, target: '_blank', rel: 'noopener' } : { href: '#contacto' });

/** What a guest said, next to the thing they said it about. */
function Quote({ author, text }: { author: string; text: string }) {
  return (
    <figure class="hm-quote">
      <span class="hm-quote__stars" aria-hidden="true">
        {T.quotes.stars}
      </span>
      <blockquote>{text}</blockquote>
      <figcaption>
        <strong>{author}</strong> {T.quotes.source}
      </figcaption>
    </figure>
  );
}

/** The day ends here: the house, at night, with the mascot asleep in her bed. */
export function Inn() {
  const s = T.inn;
  return (
    <section class="hm-section hm-section--dark hm-night" id="hospedaje">
      <div class="hm-wrap hm-inn">
        <div class="hm-inn__scene">
          <img class="hm-inn__photo" src={assets.site.room} alt={s.photo} loading="lazy" />
          <Sleeper />
        </div>
        <div class="hm-house__words">
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
          <ul class="hm-points">
            {s.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div class="hm-actions">
            <a class="hm-btn hm-btn--brand" href="/lodging">
              {s.primary}
            </a>
          </div>
          <Quote {...s.quote} />
        </div>
      </div>
    </section>
  );
}

/** The next morning: the school, the main reason to stay. */
export function School() {
  const s = T.school;
  return (
    <section class="hm-section hm-school" id="escuela">
      <div class="hm-wrap hm-school__cols">
        <div class="hm-house__words">
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
          <div class="hm-actions">
            <a class="hm-btn hm-btn--brand" {...known(home.links.school)}>
              {s.primary}
            </a>
          </div>
          <Quote {...s.quote} />
        </div>
        <div class="hm-school__photo">
          <img src={assets.school} alt={s.photo} loading="lazy" />
        </div>
        <dl class="hm-figures">
          {s.facts.map((f) => (
            <div key={f.label}>
              <dt>
                <span class="hm-sr">{f.value}</span>
                <Relief text={f.value} cls="hm-relief" />
              </dt>
              <dd>{f.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** The cafe: only shown and located, nothing is ordered from here. */
export function Cafe() {
  const s = T.cafe;
  const place = T.footer.places.find((p) => p.name === s.kicker)!;
  return (
    <section class="hm-section hm-cafe" id="cafe">
      <div class="hm-wrap hm-cafe__cols">
        <img class="hm-cafe__photo" src={assets.site.cafe} alt={s.photo} loading="lazy" />
        <div class="hm-house__words">
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
          <div class="hm-actions">
            <a class="hm-btn hm-btn--cafe" {...known(home.map + encodeURIComponent(place.query))}>
              {s.primary}
            </a>
            <span class="hm-cafe__address">{place.address}</span>
          </div>
          <Quote {...s.quote} />
        </div>
      </div>
    </section>
  );
}

/** For the businesses of the city that want to be shown here. */
export function Partners() {
  const s = T.partners;
  return (
    <section class="hm-section hm-section--light" id="negocios">
      <div class="hm-wrap">
        <div class="hm-partners" style={{ borderImageSource: `url(${assets.inn.weave})` }}>
          <p class="hm-kicker">{s.kicker}</p>
          <h2 class="hm-title">
            <Title a={s.title} b={s.accent} />
          </h2>
          <p class="hm-text">{s.text}</p>
          <a class="hm-btn hm-btn--brand" {...known(home.links.whatsapp)}>
            {s.primary}
          </a>
        </div>
      </div>
    </section>
  );
}
