import { S } from '@/config/strings';
import { formatMoney } from '@/core/money';

/** Money as the customer reads it (e.g. "20,00 Bs"): the shared formatter plus the shop's currency symbols. */
export const money = (cents: number, currency: string): string => formatMoney(cents, currency, S.locale, S.currencySymbols);
