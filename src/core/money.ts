import type { Cents } from './menu/types';

const formatters = new Map<string, Intl.NumberFormat>();

/** Formats minor units with a cached Intl formatter (creating one is slow). */
export function formatMoney(amount: Cents, currency: string, locale = 'es'): string {
  const key = `${locale}|${currency}`;
  let fmt = formatters.get(key);
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale, { style: 'currency', currency });
    formatters.set(key, fmt);
  }
  return fmt.format(amount / 100);
}
