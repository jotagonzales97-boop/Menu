/** What a business typed in the invitation, so that the form does not ask for it again. */
import { signal } from '@preact/signals';
import type { Category, Listing } from '@/core/listings/types';

export const draft = signal<{ name: string; category: Category }>({ name: '', category: 'eat' });

/** What the form starts from when it is opened from the profile: a draft to go on with, or a date to hold. */
export const resume = signal<Partial<Listing> | null>(null);
