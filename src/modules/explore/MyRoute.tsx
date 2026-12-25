import { explore } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { dayPlan, HOURS, routeUrl } from '@/core/listings/route';
import { Title } from '@/shared/brand/Chrome';
import { Photo, Sheet } from '@/shared/listings/Card';
import { hours, setHour } from '@/shared/listings/route';
import { dayName, mapUrl, type Item } from '@/shared/listings/show';

const r = T.route;

/** A corner of the page where what is kept piles up, always in view on a wide screen. */
export function RouteStrip({ stops, onOpen }: { stops: Item[]; onOpen: () => void }) {
  return (
    <section class="ex-strip" aria-label={r.name}>
      <h2>
        {r.name} {stops.length > 0 && <span>{r.count(stops.length)}</span>}
      </h2>
      {stops.length ? (
        <button type="button" onClick={onOpen}>
          <span class="ex-strip__photos" aria-hidden="true">
            {stops.slice(-6).map((s) => (
              <i key={s.id}>
                <Photo item={s} />
              </i>
            ))}
          </span>
          <strong>{r.open}</strong>
        </button>
      ) : (
        <p>{r.empty}</p>
      )}
    </section>
  );
}

/** The whole route, from morning to night, on its way to the map or to a chat. */
export function RouteSheet({ stops, onRemove, onOpen, onClose }: { stops: Item[]; onRemove: (item: Item) => void; onOpen: (item: Item) => void; onClose: () => void }) {
  const plan = dayPlan(stops, hours.value);
  const walk = plan.filter((p) => p.slot !== 'trip' && p.slot !== 'dated').flatMap((p) => p.stops);
  const map = routeUrl(walk.some((s) => s.far) ? explore.drive : explore.route, walk.map((s) => s.query || s.name), explore.maxStops);
  const message = [r.message, ...plan.flatMap((p) => ['', `*${r.slots[p.slot]}*`, ...p.stops.map((s) => `- ${s.name}${s.day ? ` (${dayName(s.day)})` : ''}`)]), ...(map ? ['', map] : [])].join('\n');
  return (
    <Sheet label={r.name} onClose={onClose} cls="ex-route">
      <h2 class="ex-route__title">
        <Title a={r.title} b={r.accent} />
      </h2>
      {stops.length ? (
        <>
          <p>{r.text}</p>
          {plan.map((p) => (
            <section key={p.slot}>
              <h3>{r.slots[p.slot]}</h3>
              <ul>
                {p.stops.map((s) => (
                  <li key={s.id}>
                    <button type="button" class="ex-route__stop" onClick={() => onOpen(s)}>
                      <Photo item={s} />
                      <span>
                        <strong>{s.name}</strong>
                        <small>{s.day ? dayName(s.day) : [s.kind, s.facts.price].filter(Boolean).join(' \u00b7 ')}</small>
                      </span>
                    </button>
                    {p.slot === 'trip' || p.slot === 'dated' ? (
                      <a href={mapUrl(s.query || s.name)} target="_blank" rel="noopener">
                        {r.there}
                      </a>
                    ) : (
                      <select aria-label={r.hour(s.name)} value={p.slot} onChange={(e) => setHour(s.name, e.currentTarget.value as (typeof HOURS)[number])}>
                        {p.slot === 'any' && <option value="any">{r.slots.any}</option>}
                        {HOURS.map((h) => (
                          <option key={h} value={h}>
                            {T.when[h]}
                          </option>
                        ))}
                      </select>
                    )}
                    <button type="button" class="ex-route__drop" aria-label={r.remove(s.name)} onClick={() => onRemove(s)} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <div class="hm-actions">
            {map && (
              <a class="hm-btn hm-btn--brand" href={map} target="_blank" rel="noopener">
                {r.map}
              </a>
            )}
            <a class="hm-btn hm-btn--ghost" href={`${explore.chat}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener">
              {r.send}
            </a>
          </div>
        </>
      ) : (
        <p>{r.empty}</p>
      )}
    </Sheet>
  );
}
