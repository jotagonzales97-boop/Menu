import { signal } from '@preact/signals';
import type { RoomId } from '@/config/lodging';
import { addDays } from '@/core/lodging/quote';

const today = new Date().toISOString().slice(0, 10);

/** The stay being asked for, shared by the search bar, the room cards and the booking form. */
export const stay = signal({
  room: 'private' as RoomId,
  arrival: addDays(today, 1),
  departure: addDays(today, 3),
  guests: 2,
  name: '',
  student: false,
  message: '',
});

export const change = (part: Partial<typeof stay.value>): void => {
  stay.value = { ...stay.value, ...part };
};
