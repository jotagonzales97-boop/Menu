/** The same shape as the Spanish words, any of them left out. */
export type Words<T> = T extends string ? string : T extends number | boolean ? T : T extends (...args: infer A) => unknown ? (...args: A) => string : { -readonly [K in keyof T]?: Words<T[K]> };
