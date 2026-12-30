/*
 * The counter of the brand: its things, how many there are, what was put aside and sold, who attends and what is
 * offered to businesses. Pure: every change returns a new state, money is integer cents.
 */

export const PAID = ['featured', 'cover'] as const;

export interface Product {
  id: string;
  /** In cents; 0 = not set, one has to ask. */
  price: number;
  /** An empty name is the only size of a thing that has none. */
  sizes: string[];
  stock: Record<string, number>;
  /** Until somebody counts it, how many there are is not known. */
  counted: boolean;
  shown: boolean;
}

export interface Reservation {
  id: string;
  product: string;
  size: string;
  qty: number;
  name: string;
  phone: string;
  /** yyyy-mm-dd */
  at: string;
  status: 'waiting' | 'sold' | 'cancelled';
}

export interface Sale {
  id: string;
  product: string;
  size: string;
  qty: number;
  cents: number;
  at: string;
  /** Who was at the counter. */
  by: string;
}

/** What a business can take to come out first. */
export interface Offer {
  plan: (typeof PAID)[number];
  days: number;
  cents: number;
  on: boolean;
}

export interface OfficeState {
  products: Product[];
  reservations: Reservation[];
  sales: Sale[];
  cashiers: string[];
  offers: Offer[];
}

/** The counter before anybody touched it: nothing priced and nothing counted. */
export function emptyOffice(things: readonly { id: string; sizes: readonly string[] }[], offers: readonly Offer[]): OfficeState {
  return {
    products: things.map((c) => ({ id: c.id, price: 0, sizes: [...c.sizes], stock: {}, counted: false, shown: true })),
    reservations: [],
    sales: [],
    cashiers: [],
    offers: offers.map((o) => ({ ...o })),
  };
}

export interface Office {
  read(): OfficeState;
  write(state: OfficeState): void;
}

export const waiting = (s: OfficeState, product: string, size: string): number => s.reservations.filter((r) => r.status === 'waiting' && r.product === product && r.size === size).reduce((n, r) => n + r.qty, 0);

/** How many are free to be taken; null while nobody has counted them. */
export function free(s: OfficeState, product: string, size: string): number | null {
  const p = s.products.find((x) => x.id === product);
  return p?.counted ? Math.max(0, (p.stock[size] ?? 0) - waiting(s, product, size)) : null;
}

const change = (s: OfficeState, id: string, part: (p: Product) => Partial<Product>): OfficeState => ({ ...s, products: s.products.map((p) => (p.id === id ? { ...p, ...part(p) } : p)) });

export const edit = (s: OfficeState, id: string, part: Partial<Product>): OfficeState => change(s, id, () => part);

export const count = (s: OfficeState, id: string, size: string, n: number): OfficeState => change(s, id, (p) => ({ counted: true, stock: { ...p.stock, [size]: Math.max(0, Math.round(n)) } }));

/** Puts something aside for somebody; null when there is not enough. */
export function reserve(s: OfficeState, r: Reservation): OfficeState | null {
  const left = free(s, r.product, r.size);
  if (r.qty < 1 || (left !== null && left < r.qty)) return null;
  return { ...s, reservations: [r, ...s.reservations] };
}

/** A sale at the counter, of a reservation or not; null when the stock does not reach. */
export function sell(s: OfficeState, sale: Omit<Sale, 'cents'>, reservation = ''): OfficeState | null {
  const p = s.products.find((x) => x.id === sale.product);
  if (!p) return null;
  const have = p.stock[sale.size] ?? 0;
  if (p.counted && have < sale.qty) return null;
  const next = p.counted ? change(s, p.id, () => ({ stock: { ...p.stock, [sale.size]: have - sale.qty } })) : s;
  return {
    ...next,
    sales: [{ ...sale, cents: p.price * sale.qty }, ...next.sales],
    reservations: next.reservations.map((r) => (r.id === reservation ? { ...r, status: 'sold' } : r)),
  };
}

/** A line of the visitor's cart. */
export interface Line {
  product: string;
  size: string;
  qty: number;
}

export function addLine(cart: readonly Line[], product: string, size: string, step = 1): Line[] {
  const at = cart.findIndex((l) => l.product === product && l.size === size);
  if (at < 0) return step > 0 ? [...cart, { product, size, qty: step }] : [...cart];
  return cart.map((l, i) => (i === at ? { ...l, qty: l.qty + step } : l)).filter((l) => l.qty > 0);
}

/** Puts the whole cart aside, or nothing: `short` is the first line there is not enough of. */
export function reserveAll(s: OfficeState, cart: readonly Line[], who: Pick<Reservation, 'name' | 'phone' | 'at'>, id: () => string): { state: OfficeState } | { short: Line } {
  let state = s;
  for (const line of cart) {
    const next = reserve(state, { ...line, ...who, id: id(), status: 'waiting' });
    if (!next) return { short: line };
    state = next;
  }
  return { state };
}

export const cancel = (s: OfficeState, id: string): OfficeState => ({ ...s, reservations: s.reservations.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r)) });

type Raw = Record<string, unknown>;
const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((x): x is Raw => !!x && typeof x === 'object') : []);
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const whole = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);

export const parseCart = (raw: unknown): Line[] =>
  list(raw)
    .filter((x) => text(x.product) && whole(x.qty))
    .map((x) => ({ product: text(x.product), size: text(x.size), qty: whole(x.qty) }));

/** What was stored, over what there is from the start: a new thing appears, a broken record is left out. */
export function parseOffice(raw: unknown, seed: OfficeState): OfficeState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Raw;
  const stored = list(r.products);
  return {
    products: seed.products.map((p) => {
      const s = stored.find((x) => x.id === p.id);
      if (!s) return p;
      const sizes = Array.isArray(s.sizes) && s.sizes.length ? s.sizes.map(text) : p.sizes;
      const stock = (s.stock && typeof s.stock === 'object' ? s.stock : {}) as Raw;
      return { id: p.id, price: whole(s.price), sizes, stock: Object.fromEntries(sizes.map((z) => [z, whole(stock[z])])), counted: s.counted === true, shown: s.shown !== false };
    }),
    reservations: list(r.reservations)
      .filter((x) => text(x.id) && text(x.product))
      .map((x) => ({ id: text(x.id), product: text(x.product), size: text(x.size), qty: whole(x.qty) || 1, name: text(x.name), phone: text(x.phone), at: text(x.at), status: x.status === 'sold' || x.status === 'cancelled' ? x.status : 'waiting' })),
    sales: list(r.sales)
      .filter((x) => text(x.product))
      .map((x) => ({ id: text(x.id), product: text(x.product), size: text(x.size), qty: whole(x.qty) || 1, cents: whole(x.cents), at: text(x.at), by: text(x.by) })),
    cashiers: Array.isArray(r.cashiers) ? r.cashiers.map(text).filter(Boolean) : seed.cashiers,
    offers: seed.offers.map((o) => {
      const s = list(r.offers).find((x) => x.plan === o.plan);
      return s ? { plan: o.plan, days: whole(s.days) || o.days, cents: whole(s.cents), on: s.on !== false } : o;
    }),
  };
}
