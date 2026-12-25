/** What a business typed in the invitation, so that the form does not ask for it again. */
import { signal } from '@preact/signals';
import type { Category } from '@/core/listings/types';

export const draft = signal<{ name: string; category: Category }>({ name: '', category: 'eat' });
