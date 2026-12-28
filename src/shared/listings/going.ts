/** The place whose map is open: any button of the page can ask for it, and one window answers (`GoSheet`). */
import { signal } from '@preact/signals';

export interface Place {
  name: string;
  /** What to look up on the map. */
  query: string;
  address: string;
}

export const going = signal<Place | null>(null);
