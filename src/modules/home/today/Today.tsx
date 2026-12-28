import { useState } from 'preact/hooks';
import { services } from '@/app/services';
import { route } from '@/shared/listings/route';
import type { Item } from '@/shared/listings/show';
import { useDirectory } from '@/shared/listings/useDirectory';
import { GoSheet } from '@/shared/listings/Way';
import { Extra, type ExtraId } from './Extra';
import { Picks } from './Picks';
import { Plan } from './Plan';
import { Week } from './Week';
import './today.css';

/** What a window of the app shows: the visitor's week, or one of the pages that live inside it. */
export type Over = '' | 'week' | ExtraId;

/**
 * The app of the city, inside the home page: what there is to do, thrown to a side or searched, the plan for the days
 * one stays, the week, the food and the chronicles. Nothing of it asks to go anywhere.
 */
export function Today() {
  const dir = useDirectory(services.directory);
  const [over, setOver] = useState<Over>('');
  const stops = route.value.map((name) => dir.items.find((i) => i.name === name)).filter((i): i is Item => !!i);
  const close = () => setOver('');
  return (
    <div class="ap">
      <Picks dir={dir} stops={stops} onOver={setOver} />
      <Plan dir={dir} onWeek={() => setOver('week')} />
      {over === 'week' && <Week stops={stops} today={dir.now.today} onRemove={dir.keep} onOpen={dir.open} onClose={close} />}
      {(over === 'cocina' || over === 'cronicas' || over === 'carta') && <Extra id={over} onClose={close} onWeek={() => setOver('week')} />}
      {dir.sheet}
      <GoSheet />
    </div>
  );
}
