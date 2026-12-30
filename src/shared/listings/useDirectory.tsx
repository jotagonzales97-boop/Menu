import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { cityNow } from '@/core/events/calendar';
import type { Directory, Listing, Rsvps } from '@/core/listings/types';
import { Details } from './Card';
import { route, toggleStop } from './route';
import { everything, type Item } from './show';

/** What there is to do right now, and the window that opens on one of them (`sheet`). */
export function useDirectory(directory: Directory & Rsvps, /** Something was just kept; true closes the window over it. */ onKept?: () => boolean) {
  const [now, setNow] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  const [listings, setListings] = useState<Listing[]>([]);
  const [shown, setShown] = useState<Item | null>(null);

  useEffect(() => {
    let alive = true;
    void directory.live().then((l) => alive && setListings(l), () => undefined);
    const clock = setInterval(() => setNow(cityNow(Date.now(), CITY_UTC_OFFSET)), 20_000);
    return () => {
      alive = false;
      clearInterval(clock);
    };
  }, []);

  const { today, moment } = now;
  const items = useMemo(() => everything(listings, today, moment), [listings, today, moment]);
  /** A listing counts as seen once a visit, however many times it goes by. */
  const met = useRef(new Set<string>());
  const seen = (item: Item) => {
    if (!item.listed || met.current.has(item.id)) return;
    met.current.add(item.id);
    directory.track(item.id, 'views');
  };
  const go = (item: Item) => item.listed && directory.track(item.id, 'clicks');
  /** Into the route, or out of it. */
  const keep = (item: Item) => {
    if (item.listed && !route.value.includes(item.name)) directory.track(item.id, 'saves');
    toggleStop(item.name);
    if (route.value.includes(item.name) && onKept?.()) setShown(null);
  };
  const open = (item: Item) => {
    seen(item);
    setShown(item);
  };
  const sheet = shown && <Details item={shown} today={today} rsvps={directory} onClose={() => setShown(null)} onGo={() => go(shown)} onKeep={() => keep(shown)} />;
  return { now, items, listings, open, seen, go, keep, sheet };
}
