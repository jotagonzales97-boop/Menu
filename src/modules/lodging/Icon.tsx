import { Icon as Woven, type IconId } from '@/shared/listings/Icon';

/** The icons of the perks and the house rules, by the names config/lodging.ts gives them. */
const ids: Record<string, IconId> = { wifi: 'wifi', water: 'water', kitchen: 'pot', sun: 'sun', card: 'coin', calendar: 'week', clock: 'clock', exit: 'exit' };

export const Icon = ({ name }: { name: string }) => <Woven id={ids[name] ?? 'about'} />;
