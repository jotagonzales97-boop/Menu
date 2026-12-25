/* Requests about a listing that is already shown. Nothing changes until the team says yes. */
import type { Ask, Entry, Listing } from './types';

/** What an owner may ask to change; plan, push, stars and status belong to the team. */
export const EDITABLE = ['name', 'kind', 'category', 'short', 'story', 'photo', 'address', 'day', 'hours', 'price', 'lasts', 'whatsapp', 'link'] as const;
export type Editable = (typeof EDITABLE)[number];

/** Fields that would be different. */
export const changes = (now: Listing, proposal: Listing): Editable[] => EDITABLE.filter((f) => now[f] !== proposal[f]);

/** The listing with the correction in it, and everything that belongs to the team as it was. */
export const amended = (now: Listing, proposal: Listing): Listing => ({ ...now, ...Object.fromEntries(EDITABLE.map((f) => [f, proposal[f]])) });

/** Whether it was asked from the number the listing was sent with. It is not proof, only a hint for the team. */
export const sameSender = (ask: Ask, entry: Entry): boolean => ask.phone !== '' && ask.phone === entry.contact.phone;

/** Whether a number sent something that ended up blocked. */
export const isBlocked = (entries: readonly Entry[], phone: string): boolean => phone !== '' && entries.some((e) => e.listing.status === 'blocked' && e.contact.phone === phone);
