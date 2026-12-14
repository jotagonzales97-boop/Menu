/** Money is always an integer in minor units (cents) to avoid float errors. */
export type Cents = number;

export interface Category {
  id: string;
  name: string;
  /** Lower first. */
  order: number;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: Cents;
  /** Empty = use the placeholder image. */
  image: string;
  tags: string[];
  available: boolean;
  /** What it is made of, shown on the product sheet. */
  ingredients: string[];
  /** Optional additions with their price (information only for now). */
  extras: Extra[];
  /** A drink that is built in layers: each one can be taken out ("con / sin") and the photo follows. */
  build?: ProductBuild;
}

/** `base`: picture of the empty start (image key); every layer names itself and the picture of the glass once it is added. */
export interface ProductBuild {
  base: string;
  layers: BuildLayer[];
}

export interface BuildLayer {
  name: string;
  image: string;
}

export interface Extra {
  name: string;
  price: Cents;
}

export interface MenuData {
  /** Bump on every content change: decides whether a remote copy is newer. */
  version: number;
  /** ISO 4217 code, e.g. "BOB". */
  currency: string;
  categories: Category[];
  products: Product[];
}

/** One notebook page = one product (plus where its category starts). */
export interface NotebookPage {
  product: Product;
  category: Category;
  /** First page of its category: the tab for the category jumps here. */
  startsCategory: boolean;
}
