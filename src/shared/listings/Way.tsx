import { useState } from 'preact/hooks';
import { home } from '@/config/home';
import { exploreText } from '@/config/strings/explore';
import { Sheet } from './Card';
import { calm } from '@/shared/anim/fly';
import { Chin } from '@/shared/loom/pieces';
import { Icon } from './Icon';
import { mapUrl } from './show';
import { going, type Place } from './going';
import './way.css';

const t = exploreText.way;

/** "How to get there": it opens the map without leaving the page. `small`: only the pin. */
export function GoButton({ place, small, cls = '', onGo, hidden }: { place: Place; small?: boolean; cls?: string; /** The visitor asked for the way. */ onGo?: () => void; hidden?: boolean }) {
  const [off, setOff] = useState(false);
  const open = () => {
    going.value = { name: place.name, query: place.query, address: place.address };
    setOff(false);
  };
  return (
    <button
      type="button"
      class={`wy-go notch${small ? ' wy-go--small' : ''} ${cls}`}
      tabIndex={hidden ? -1 : undefined}
      aria-label={small ? `${t.go}: ${place.name}` : undefined}
      onClick={(e) => {
        e.stopPropagation();
        onGo?.();
        if (small || calm()) return open();
        setOff(true);
        setTimeout(open, 420);
      }}
    >
      <Icon id="pin" />
      {!small && (
        <>
          {t.go}
          <Chin does={off ? 'run' : 'sit'} size={52} cls={off ? 'is-off' : ''} />
        </>
      )}
    </button>
  );
}

/** The map of one place, and the two ways of getting there from wherever one is. */
function Map({ place }: { place: Place }) {
  const [copied, setCopied] = useState(false);
  const to = encodeURIComponent(place.query);
  return (
    <Sheet label={t.map(place.name)} onClose={() => (going.value = null)} cls="wy">
      <iframe title={t.map(place.name)} src={`${home.embed}${to}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      <div class="wy-words">
        <h2>{place.name}</h2>
        {place.address && (
          <p>
            {place.address}
            <button
              type="button"
              onClick={() =>
                void navigator.clipboard?.writeText(`${place.name}, ${place.address}`).then(
                  () => setCopied(true),
                  () => undefined,
                )
              }
            >
              {copied ? t.copied : t.copy}
            </button>
          </p>
        )}
        <div class="wy-ways">
          <a class="ls-go ls-go--main notch" href={`${home.directions}${to}&travelmode=walking`} target="_blank" rel="noopener">
            {t.walk}
          </a>
          <a class="ls-go ls-go--dark notch" href={`${home.directions}${to}&travelmode=driving`} target="_blank" rel="noopener">
            {t.drive}
          </a>
        </div>
        <a class="wy-open" href={mapUrl(place.query)} target="_blank" rel="noopener">
          {t.open}
        </a>
      </div>
    </Sheet>
  );
}

export function GoSheet() {
  const place = going.value;
  return place ? <Map key={place.query} place={place} /> : null;
}
