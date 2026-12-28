import type { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { exploreText as T } from '@/config/strings/explore';
import { Sheet } from '@/shared/listings/Card';
import type { Inside } from '@/shared/guide/pages';

export type ExtraId = 'cocina' | 'cronicas' | 'carta';

/** The pages that live inside the app. Each arrives the first time it is opened. */
const pages: Record<ExtraId, () => Promise<FunctionComponent<Inside>>> = {
  cocina: () => import('@/shared/guide/pages').then((m) => m.Cocina),
  cronicas: () => import('@/shared/guide/Cronicas').then((m) => m.Cronicas),
  carta: () => import('@/shared/guide/pages').then((m) => m.Carta),
};

export function Extra({ id, onClose, onWeek }: { id: ExtraId; onClose: () => void; onWeek: () => void }) {
  const [Page, setPage] = useState<FunctionComponent<Inside> | null>(null);
  const [lost, setLost] = useState(false);
  useEffect(() => {
    let alive = true;
    pages[id]().then(
      (page) => alive && setPage(() => page),
      () => alive && setLost(true),
    );
    return () => {
      alive = false;
    };
  }, [id]);
  const places = () => {
    onClose();
    // the cards listen for this address, also when it was the one already there
    if (location.hash === '#comer') dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = 'comer';
  };
  return (
    <Sheet label={T.home.extras[id][0]} onClose={onClose} cls="ap-page">
      {Page ? <Page onExit={onClose} onWeek={onWeek} onPlaces={places} /> : <p class="ap-page__wait">{lost ? T.home.lost : T.home.wait}</p>}
    </Sheet>
  );
}
