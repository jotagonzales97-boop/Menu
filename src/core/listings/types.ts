/* The directory: businesses and events of the city, sent by their owners and shown once the team approves them. */

export const CATEGORIES = ['see', 'eat', 'do', 'shop', 'sleep', 'learn'] as const;
export type Category = (typeof CATEGORIES)[number];

/** What a business pays for: nothing, the first places of its category, or also a place on the home page. */
export const PLANS = ['free', 'featured', 'cover'] as const;
export type Plan = (typeof PLANS)[number];

/** `paused`: kept but not shown. `blocked`: not shown, and whoever sent it cannot send anything else. */
export const STATUSES = ['pending', 'live', 'paused', 'blocked'] as const;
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
  /** What it costs, and how long it takes, in the owner's words. */
  price: string;
  lasts: string;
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

/** What can be asked about a listing that is already shown: its owner corrects it or takes it off, anyone reports a problem. */
export const ASKS = ['edit', 'remove', 'report'] as const;

export interface Ask {
  id: string;
  kind: (typeof ASKS)[number];
  person: string;
  phone: string;
  note: string;
  /** The listing as it should be, when it is a correction. */
  proposal: Listing | null;
  /** yyyy-mm-dd */
  sentAt: string;
}

export interface Entry {
  listing: Listing;
  contact: Contact;
  /** For the team: why it was hidden or blocked, what was agreed. */
  note: string;
  /** Waiting for an answer, oldest first. */
  asks: Ask[];
  /** Times its card was seen, times someone went on to its map, chat or page, and times it was put in a route. */
  views: number;
  clicks: number;
  saves: number;
}

/** Message of the error when the sender is blocked. */
export const BLOCKED = 'blocked';

export const TRACKED = ['views', 'clicks', 'saves'] as const;
export type Tracked = (typeof TRACKED)[number];

/** The public side. */
export interface Directory {
  /** `device`: nothing leaves this browser (no server set up yet). */
  readonly mode: 'device' | 'server';
  /** The approved listings; the last known ones when there is no connection. */
  live(): Promise<Listing[]>;
  /** Sends a listing to be reviewed. Rejects when it could not be stored; with BLOCKED when the sender is blocked. */
  submit(listing: Listing, contact: Contact): Promise<void>;
  /** Asks for something about a listing. Nothing changes until the team accepts it. Rejects like `submit`. */
  ask(id: string, ask: Ask): Promise<void>;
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
  /** Closes a request, once it is dealt with. */
  dismiss(id: string, askId: string): Promise<void>;
  /** For ever, with its picture. */
  remove(listing: Listing): Promise<void>;
}
