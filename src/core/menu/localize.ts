import type { MenuData } from './types';

/**
 * The words of the menu in one language. The menu file itself stays in its own language (Spanish) and keeps
 * its names as keys, so orders, extras and layers keep working whatever language is shown.
 */
export interface MenuText {
  categories: Readonly<Record<string, string>>;
  /** By product id. */
  products: Readonly<Record<string, { name?: string; description?: string }>>;
  /** Extra names, shared by every product (key = the name in the menu file). */
  extras: Readonly<Record<string, string>>;
  /** Layer names of built drinks and ingredient names (key = the name in the menu file). */
  parts: Readonly<Record<string, string>>;
}

/** The same menu with its words in another language; whatever has no translation stays as it is. */
export function localizeMenu(menu: MenuData, text: MenuText | null): MenuData {
  if (!text) return menu;
  const part = (n: string): string => text.parts[n] ?? n;
  return {
    ...menu,
    categories: menu.categories.map((c) => ({ ...c, name: text.categories[c.id] ?? c.name })),
    products: menu.products.map((p) => {
      const t = text.products[p.id];
      return {
        ...p,
        name: t?.name ?? p.name,
        description: t?.description ?? p.description,
        ingredients: p.ingredients.map(part),
        extras: p.extras.map((e) => ({ ...e, name: text.extras[e.name] ?? e.name })),
        build: p.build ? { ...p.build, layers: p.build.layers.map((l) => ({ ...l, name: part(l.name) })) } : undefined,
      };
    }),
  };
}

const rec = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});

/** Keeps only the string values of an object (untrusted JSON never throws, it just gives less). */
const strings = (v: unknown): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const [k, x] of Object.entries(rec(v))) if (typeof x === 'string' && x !== '') out[k] = x;
  return out;
};

/** A `MenuText` from untrusted JSON: anything missing or wrongly typed is simply left out. */
export function parseMenuText(raw: unknown): MenuText {
  const root = rec(raw);
  const products: Record<string, { name?: string; description?: string }> = {};
  for (const [id, v] of Object.entries(rec(root.products))) {
    const { name, description } = strings(v);
    products[id] = { ...(name ? { name } : {}), ...(description ? { description } : {}) };
  }
  return { categories: strings(root.categories), products, extras: strings(root.extras), parts: strings(root.parts) };
}
