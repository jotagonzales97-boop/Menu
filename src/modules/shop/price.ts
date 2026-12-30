import { shopText as T } from '@/config/strings/shop';
import { formatUsd } from '@/core/lodging/quote';

export const price = (cents: number): string => (cents ? formatUsd(cents, T.currency) : T.ask);
