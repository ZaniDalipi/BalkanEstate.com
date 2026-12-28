/** Everybody on the test site. The sign-in name is `<account>@try.test`. */

export const PASSWORD = 'TryPlans2026!';
export const emailOf = (account: string): string => (account.includes('@') ? account : `${account}@try.test`);

export type Plan = 'pro_monthly' | 'pro_yearly' | 'buyer_pro_monthly' | 'agency_yearly';

export interface Account {
  account: string;
  name: string;
  role: 'agent' | 'private_seller' | 'buyer' | 'super_admin';
  plan?: Plan;
  /** The agency they are in, and how they got in. */
  agency?: { name: string; by: 'owner' | 'code' | 'pro' };
  /** Listings online, as a private seller and for the agency. */
  listings?: { own?: number; agency?: number };
  /** A flat that is rented, so it takes no place until it is available again. */
  rented?: true;
  /** Drafts for the agency that never were online. */
  drafts?: number;
  /** Counted as posted this month or year, without listings. */
  posted?: number;
}

const ADRIA = 'Adria Homes';
const FULL = 'Full House';
const ENDED = 'Ended Estates';
const MOVES = 'Moving Agency';

export const AGENCIES: { name: string; city: string; ends?: true }[] = [
  { name: ADRIA, city: 'Budva' }, { name: FULL, city: 'Tirana' }, { name: ENDED, city: 'Skopje', ends: true }, { name: MOVES, city: 'Split' },
];

const agent = (account: string, name: string, more: Omit<Partial<Account>, 'account' | 'name'> = {}): Account => ({ account, name, role: 'agent', ...more });

export const ACCOUNTS: Account[] = [
  { account: 'admin', name: 'Ada Admin', role: 'super_admin' },
  // On their own
  agent('free', 'Fred Free'),
  agent('monthly', 'Mona Monthly', { plan: 'pro_monthly' }),
  agent('yearly', 'Yann Yearly', { plan: 'pro_yearly' }),
  agent('yearly100', 'Yoko Hundred', { plan: 'pro_yearly', posted: 100 }),
  agent('five', 'Filip Five', { plan: 'pro_monthly', listings: { own: 5 } }),
  { account: 'seller', name: 'Sara Seller', role: 'private_seller', listings: { own: 2 }, rented: true },
  { account: 'buyer', name: 'Bela Buyer', role: 'buyer' },
  { account: 'buyerpro', name: 'Bruno Buyerpro', role: 'buyer', plan: 'buyer_pro_monthly' },
  // Adria Homes: runs, 2 of 5 seats taken, 3 unused codes
  agent('adria', 'Olga Owner', { plan: 'agency_yearly', agency: { name: ADRIA, by: 'owner' }, listings: { agency: 1 } }),
  agent('adria-code1', 'Carl Coded', { agency: { name: ADRIA, by: 'code' }, listings: { own: 1, agency: 1 } }),
  agent('adria-code2', 'Cora Coded', { agency: { name: ADRIA, by: 'code' } }),
  agent('adria-monthly', 'Milo Member', { plan: 'pro_monthly', agency: { name: ADRIA, by: 'pro' }, listings: { own: 5, agency: 2 } }),
  agent('adria-yearly', 'Yara Member', { plan: 'pro_yearly', agency: { name: ADRIA, by: 'pro' } }),
  // Full House: all 5 seats taken by codes
  agent('full', 'Otto Owner', { plan: 'agency_yearly', agency: { name: FULL, by: 'owner' } }),
  ...[1, 2, 3, 4, 5].map((n) => agent(`full-code${n}`, `Full Coded ${n}`, { agency: { name: FULL, by: 'code' } })),
  agent('full-monthly1', 'First Waiting', { plan: 'pro_monthly', agency: { name: FULL, by: 'pro' } }),
  agent('full-monthly2', 'Second Waiting', { plan: 'pro_monthly', agency: { name: FULL, by: 'pro' } }),
  // Ended Estates: its plan has ended
  agent('ended', 'Ema Owner', { agency: { name: ENDED, by: 'owner' } }),
  agent('ended-code', 'Edi Coded', { agency: { name: ENDED, by: 'code' } }),
  agent('ended-yearly', 'Eno Member', { plan: 'pro_yearly', agency: { name: ENDED, by: 'pro' } }),
  // A second running agency, to move to
  agent('moving', 'Mira Owner', { plan: 'agency_yearly', agency: { name: MOVES, by: 'owner' }, drafts: 2 }),
];
