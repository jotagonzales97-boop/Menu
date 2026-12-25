import { useEffect, useMemo, useState } from 'preact/hooks';
import { CITY_UTC_OFFSET } from '@/config/explore';
import { cityNow } from '@/core/events/calendar';
import type { Directory, Listing } from '@/core/listings/types';
import { Details } from './Card';
import { refreshRoute } from './route';
import { agenda, everything, type Item } from './show';

/** What there is to do right now, and the window that opens on one of them (`sheet`). */
export function useDirectory(directory: Directory) {
  const [now, setNow] = useState(() => cityNow(Date.now(), CITY_UTC_OFFSET));
  const [listings, setListings] = useState<Listing[]>([]);
  const [shown, setShown] = useState<Item | null>(null);

  useEffect(() => {
    let alive = true;
    refreshRoute();
    void directory.live().then((l) => alive && setListings(l), () => undefined);
    const clock = setInterval(() => setNow(cityNow(Date.now(), CITY_UTC_OFFSET)), 20_000);
    return () => {
      alive = false;
      clearInterval(clock);
    };
  }, []);

  const { today, moment } = now;
  const items = useMemo(() => everything(listings, today, moment), [listings, today, moment]);
  const dates = useMemo(() => agenda(listings, today), [listings, today]);
  const open = (item: Item) => {
    if (item.listed) directory.track(item.id, 'views');
    setShown(item);
  };
  const sheet = shown && <Details item={shown} today={today} onClose={() => setShown(null)} onGo={() => shown.listed && directory.track(shown.id, 'clicks')} />;
  return { now, items, dates, open, sheet };
}
