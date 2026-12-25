import { assets } from '@/config/assets';
import { housesText } from '@/config/strings/houses';
import { site } from '@/config/strings/site';
import { Footer, Header, Title, usePageTitle } from '@/shared/brand/Chrome';
import { Portal } from '@/shared/brand/Portal';
import { Quote } from '@/shared/brand/Quote';
import { mapUrl } from '@/shared/listings/show';
import './cafe.css';

const T = housesText.cafe;

/** The cafe's own page. Short on purpose: it shows the yard and how to get there; nothing is ordered from here. */
export function CafeModule() {
  usePageTitle(T.page);
  const place = site.footer.places.find((p) => p.name === T.name)!;
  const go = (
    <a class="hm-btn hm-btn--cafe" href={mapUrl(place.query)} target="_blank" rel="noopener">
      {T.go}
    </a>
  );
  return (
    <div class="hm cf">
      <Header current="/cafe" />
      <main>
        <section class="cf-hero">
          <div class="hm-wrap">
            <p class="cf-name">{T.name}</p>
            <h1>
              <Title a={T.title} b={T.accent} />
            </h1>
            <p>{T.lead}</p>
            <div class="hm-actions">
              {go}
              <span>{place.address}</span>
            </div>
          </div>
        </section>
        <section class="cf-shelf" aria-label={T.shelf}>
          <h2>{T.shelf}</h2>
          <ul>
            {T.items.map((i) => (
              <li key={i.name}>
                <img src={assets.shelf[i.photo]} alt="" loading="lazy" />
                <div>
                  <strong>{i.name}</strong>
                  <p>{i.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section class="hm-section cf-yard">
          <div class="hm-wrap">
            <Portal stone="recoleta" lazy>
              <img src={assets.site.cafe} alt={T.yard.photo} loading="lazy" />
            </Portal>
            <div>
              <h2 class="hm-title">
                <Title a={T.yard.title} b={T.yard.accent} />
              </h2>
              <p>{T.yard.text}</p>
              <Quote {...T.quote} />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
