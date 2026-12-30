import { useEffect, useState } from 'preact/hooks';
import { traveller } from '@/shared/listings/route';
import { services } from '@/app/services';
import { exploreText as T } from '@/config/strings/explore';
import { useDirectory } from '@/shared/listings/useDirectory';
import { GoSheet } from '@/shared/listings/Way';
import { showTab, tab, enterApp } from '../app/state';
import { Extra, type ExtraId } from './Extra';
import { HelperWindow } from './HelperWindow';
import { Teaser } from './Teaser';
import './today.css';

/** What a window of the app shows: one of the pages that live inside it, or the guide that asks and recommends. */
export type Over = '' | 'helper' | ExtraId;

type Screen = typeof import('../app/AppScreen').AppScreen;

/**
 * The app of the city. On the home page only a taste of it; opened, it takes the whole screen (see app/AppScreen) and
 * closes back to where one was. Its pages arrive the first time it is opened.
 */
export function Today() {
  // from the home page, keeping a place takes into the app; inside it, one stays where one is
  const dir = useDirectory(services.directory, () => {
    if (tab.value) return false;
    enterApp(!!traveller.value?.name);
    return true;
  });
  const [over, setOver] = useState<Over>('');
  const [App, setApp] = useState<Screen | null>(null);
  const [lost, setLost] = useState(false);
  const open = tab.value;
  useEffect(() => {
    if (!open || App) return;
    setLost(false);
    void import('../app/AppScreen').then(
      (m) => setApp(() => m.AppScreen),
      () => setLost(true),
    );
  }, [open]);
  const close = () => setOver('');
  const toDays = () => (close(), showTab('viaje'));

  return (
    <div class="ap">
      <Teaser dir={dir} />
      {open && App && <App dir={dir} onOver={setOver} />}
      {lost && open && (
        <p class="ap-wait" role="alert">
          {T.home.lost}
        </p>
      )}
      {over === 'helper' && <HelperWindow dir={dir} onClose={close} onDays={toDays} />}
      {over && over !== 'helper' && <Extra id={over} onClose={close} onWeek={toDays} />}
      {dir.sheet}
      <GoSheet />
    </div>
  );
}
