import { assets } from '@/config/assets';
import { home } from '@/config/home';
import { site as T } from '@/config/strings/site';
import { Title } from '@/shared/brand/Chrome';
import { Portal } from '@/shared/brand/Portal';
import { useSeen } from './useSeen';

/**
 * The four doors to the guide, as real doors: each in its own portal of the city, two leaves with a woven creature
 * across them, and the photo behind.
 * They open under the pointer; on a touch screen, the one in view opens by itself.
 */
export function Doors() {
  const s = T.guide;
  const ref = useSeen<HTMLUListElement>({ share: 0.8, again: true });
  return (
    <section class="hm-section hm-section--light hm-guide" id="guia">
      <header class="hm-wrap hm-center">
        <p class="hm-kicker">{s.kicker}</p>
        <h2 class="hm-title">
          <Title a={s.title} b={s.accent} />
        </h2>
      </header>
      <ul class="hm-doors" ref={ref}>
        {s.doors.map((d) => (
          <li key={d.id} data-seen>
            <a class={`hm-door hm-door--${d.id}`} href={d.id === 'alma' ? '/explore' : `/guide/${d.id}`}>
              <span class="hm-door__frame" aria-hidden="true">
                <Portal {...home.doors[d.id]} lazy>
                  <img src={assets.doors[d.id]} alt="" loading="lazy" />
                  {['left', 'right'].map((side) => (
                    <i key={side} class={`hm-door__leaf hm-door__leaf--${side}`}>
                      <img src={assets.doorMarks[d.id]} alt="" loading="lazy" />
                    </i>
                  ))}
                </Portal>
              </span>
              <strong>{d.name}</strong>
              <span>{d.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
