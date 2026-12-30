import { signal } from '@preact/signals';
import { appConfig } from '@/config/app';
import { addLine, parseCart, type Line } from '@/core/office/office';

const key = `${appConfig.storagePrefix}cart`;

function stored(): Line[] {
  try {
    return parseCart(JSON.parse(localStorage.getItem(key) ?? 'null'));
  } catch {
    return [];
  }
}

/** What the visitor means to hold; kept on their device. */
export const cart = signal<Line[]>(stored());

export function setCart(lines: Line[]): void {
  cart.value = lines;
  try {
    localStorage.setItem(key, JSON.stringify(lines));
  } catch {
    // a full storage: the cart lasts while the page is open
  }
}

export const put = (product: string, size: string, step = 1): void => setCart(addLine(cart.value, product, size, step));

export const pieces = (): number => cart.value.reduce((n, l) => n + l.qty, 0);
