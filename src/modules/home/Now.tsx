import { services } from '@/app/services';
import { explore } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { Title } from '@/shared/brand/Chrome';
import { Card } from '@/shared/listings/Card';
import { useDirectory } from '@/shared/listings/useDirectory';

/** A taste of "what to do": what suits this very hour in the city, and the business that pays for the front page. */
export function Now() {
  const { now, items, open, sheet } = useDirectory(services.directory);
  const covers = items.filter((i) => i.plan === 'cover');
  // with several of them, each minute it is another one's turn
  const cover = covers[Number(now.time.slice(3)) % (covers.length || 1)];
  const picks = items.filter((i) => i.moments.includes(now.moment)).slice(0, explore.now);
  return (
    <section class="hm-section hm-now" id="ahora">
      <div class="hm-wrap">
        <header class="hm-now__head">
          <h2 class="hm-title">
            <Title a={T.home.title} b={T.home.accent} />
          </h2>
          <p>
            <strong>
              {T.hero.clock} <time>{now.time}</time>
            </strong>
            {now.asleep ? T.hero.asleep : T.hero.moments[now.moment]}
          </p>
        </header>
        <div class="ls-grid">
          {picks.map((i) => (
            <Card key={i.id} item={i} plain onOpen={() => open(i)} />
          ))}
          {cover && <Card item={cover} onOpen={() => open(cover)} />}
        </div>
        <div class="hm-actions hm-now__more">
          <a class="hm-btn hm-btn--brand" href="/explore">
            {T.home.all}
          </a>
          <a class="hm-btn hm-btn--ghost" href="/explore/fest">
            {T.home.feasts}
          </a>
        </div>
      </div>
      {sheet}
    </section>
  );
}
