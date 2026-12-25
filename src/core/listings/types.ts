/* The directory: businesses and events of the city, sent by their owners and shown once the team approves them. */

export const CATEGORIES = ['see', 'eat', 'do', 'shop', 'sleep', 'learn'] as const;
export type Category = (typeof CATEGORIES)[number];

/** What a business pays for: nothing, the first places of its category, or also a place on the home page. */
export const PLANS = ['free', 'featured', 'cover'] as const;
export type Plan = (typeof PLANS)[number];

export const STATUSES = ['pending', 'live', 'paused', 'rejected'] as const;
export type Status = (typeof STATUSES)[number];

/** Highest push the team can give, and highest recommendation. */
export const TOP = 3;

export interface Listing {
  id: string;
  kind: 'business' | 'event';
  category: Category;
  name: string;
  /** One line for the card. */
  short: string;
  /** Why go, for the open card. */
  story: string;
  address: string;
  /** Digits with country code, or empty. */
  whatsapp: string;
  /** Web page or social network (https), or empty. */
  link: string;
  /** Opening hours of a business, or the time of an event, in the owner's words. */
  hours: string;
  /** Day of an event, yyyy-mm-dd; empty for a business. */
  day: string;
  /** Key of a picture of the site, an https address or a picture as data; empty = the woven tile of its category. */
  photo: string;
  status: Status;
  plan: Plan;
  /** Last day of the paid plan, yyyy-mm-dd. */
  planUntil: string;
  /** Extra push from the team among those of the same plan, 0 to TOP. */
  boost: number;
  /** How much the team recommends it, 0 to TOP. It is never sold. */
  stars: number;
  /** Day it was sent, yyyy-mm-dd. */
  createdAt: string;
  /** Made up, to show how the page looks when it is full. */
  sample: boolean;
}

/** What only the team sees. */
export interface Contact {
  person: string;
  phone: string;
  /** The plan the business asks for; the team turns it on when it is paid. */
  wants: Plan;
}

export interface Entry {
  listing: Listing;
  contact: Contact;
  /** Times its card was opened, and times someone went on to its map, chat or page. */
  views: number;
  clicks: number;
}

export type Tracked = 'views' | 'clicks';

/** The public side. */
export interface Directory {
  /** `device`: nothing leaves this browser (no server set up yet). */
  readonly mode: 'device' | 'server';
  /** The approved listings; the last known ones when there is no connection. */
  live(): Promise<Listing[]>;
  /** Sends a listing to be reviewed. Rejects when it could not be stored. */
  submit(listing: Listing, contact: Contact): Promise<void>;
  /** Counts a visit; it is sent later, together with the others. */
  track(id: string, what: Tracked): void;
}

/** The team's side. */
export interface Desk {
  /** Whether the visitor has to sign in first. */
  locked(): boolean;
  signIn(email: string, password: string): Promise<boolean>;
  signOut(): void;
  all(): Promise<Entry[]>;
  save(entry: Entry): Promise<void>;
  remove(id: string): Promise<void>;
}
