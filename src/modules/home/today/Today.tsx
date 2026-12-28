import { useState } from 'preact/hooks';
import { services } from '@/app/services';
import { route } from '@/shared/listings/route';
import type { Item } from '@/shared/listings/show';
import { useDirectory } from '@/shared/listings/useDirectory';
import { GoSheet } from '@/shared/listings/Way';
import { Extra, type ExtraId } from './Extra';
import { Picks } from './Picks';
import { HelperWindow } from './HelperWindow';
import { PlanSection } from './PlanSection';
import './today.css';

/** What a window of the app shows: one of the pages that live inside it, or the guide that asks and recommends. */
export type Over = '' | 'helper' | ExtraId;

const toDays = () => document.getElementById('plan')?.scrollIntoView();

/**
 * The app of the city, inside the home page: what there is to do, thrown to a side or searched, the days of the stay,
 * the food and the chronicles. Nothing of it asks to go anywhere.
 */
export function Today() {
  const dir = useDirectory(services.directory);
  const [over, setOver] = useState<Over>('');
  const stops = route.value.map((name) => dir.items.find((i) => i.name === name)).filter((i): i is Item => !!i);
  const close = () => setOver('');
  return (
    <div class="ap">
      <Picks dir={dir} stops={stops} onOver={setOver} onDays={toDays} />
      <PlanSection dir={dir} />
      {over === 'helper' && <HelperWindow dir={dir} onClose={close} onDays={() => (close(), setTimeout(toDays, 50))} />}
      {over && over !== 'helper' && <Extra id={over} onClose={close} onWeek={() => (close(), setTimeout(toDays, 50))} />}
      {dir.sheet}
      <GoSheet />
    </div>
  );
}
