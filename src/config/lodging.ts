/**
 * Lodging page: rooms and rates as they read on the owner's capture of the current site. Money is integer
 * cents (USD). Check the rates before publishing.
 */
export const lodging = {
  currency: 'USD',
  studentDiscountPercent: 15,
  /** WhatsApp number that receives booking requests (digits with country code). Empty = the guest picks the chat. */
  whatsapp: '',
  whatsappUrl: 'https://wa.me/',
  rooms: [
    { id: 'private', photo: 'private', rates: [1800, 2300], perPerson: false, maxGuests: 2, studentRate: false, dark: false },
    { id: 'shared-bath', photo: 'sharedbath', rates: [1550, 1950], perPerson: false, maxGuests: 2, studentRate: false, dark: false },
    { id: 'family', photo: 'family', rates: [3200], perPerson: false, maxGuests: 4, studentRate: true, dark: false },
    { id: 'dorm', photo: 'dorm', rates: [1200], perPerson: true, maxGuests: 6, studentRate: true, dark: true },
  ],
} as const;

export type RoomId = (typeof lodging.rooms)[number]['id'];
