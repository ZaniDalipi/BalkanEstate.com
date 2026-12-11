/**
 * Country information for the financing calculator. Country never changes the
 * currency (always EUR) or the formula — it only selects context to show.
 *
 * Market statistics, bank offers and regulatory rules are separate types and
 * are never blended into one "country average". No statistic is shipped until
 * it has been verified against its source; an empty list means the calculator
 * asks for the user's own bank rate.
 */
export const FINANCING_COUNTRIES = ['AL', 'MK', 'GR', 'BG', 'RS', 'ME', 'XK', 'BA', 'HR', 'RO'] as const;
export type FinancingCountry = (typeof FINANCING_COUNTRIES)[number];

export type VerificationStatus = 'verified' | 'unverified' | 'stale';

export interface SourceRef {
  institution: string;
  url: string;
}

export interface MarketRateStatistic {
  kind: 'marketStatistic';
  source: SourceRef;
  rateType: 'newBusinessHousingLoans' | 'outstandingHousingLoans';
  denomination: 'EUR' | 'EUR-indexed' | 'local';
  valuePct: number;
  observationPeriod: string;
  verifiedOn: string;
  expiresOn: string | null;
  methodology: string;
  status: VerificationStatus;
}

export interface RegulatoryNote {
  kind: 'regulation';
  source: SourceRef;
  summaryKey: string;
  effectiveFrom: string;
  verifiedOn: string;
  status: VerificationStatus;
}

export interface CountryFinancingInfo {
  code: FinancingCountry;
  /** Official currency of the country. Shown only to explain exchange-rate exposure. */
  localCurrency: string;
  centralBank: SourceRef;
  marketStatistics: MarketRateStatistic[];
  regulations: RegulatoryNote[];
}

const info = (code: FinancingCountry, localCurrency: string, institution: string, url: string): CountryFinancingInfo => ({
  code, localCurrency, centralBank: { institution, url }, marketStatistics: [], regulations: [],
});

export const COUNTRY_FINANCING: Record<FinancingCountry, CountryFinancingInfo> = {
  AL: info('AL', 'ALL', 'Bank of Albania', 'https://www.bankofalbania.org/'),
  MK: info('MK', 'MKD', 'National Bank of the Republic of North Macedonia', 'https://www.nbrm.mk/'),
  GR: info('GR', 'EUR', 'Bank of Greece', 'https://www.bankofgreece.gr/'),
  BG: info('BG', 'EUR', 'Bulgarian National Bank', 'https://www.bnb.bg/'),
  RS: info('RS', 'RSD', 'National Bank of Serbia', 'https://www.nbs.rs/'),
  ME: info('ME', 'EUR', 'Central Bank of Montenegro', 'https://www.cbcg.me/'),
  XK: info('XK', 'EUR', 'Central Bank of the Republic of Kosovo', 'https://bqk-kos.org/'),
  BA: info('BA', 'BAM', 'Central Bank of Bosnia and Herzegovina', 'https://www.cbbh.ba/'),
  HR: info('HR', 'EUR', 'Croatian National Bank', 'https://www.hnb.hr/'),
  RO: info('RO', 'RON', 'National Bank of Romania', 'https://www.bnr.ro/'),
};

/** Only statistics still marked verified and not past their expiry date. */
export function usableStatistics(country: CountryFinancingInfo, today: string): MarketRateStatistic[] {
  return country.marketStatistics.filter((s) => s.status === 'verified' && (s.expiresOn === null || s.expiresOn >= today));
}

const NAME_HINTS: Array<[FinancingCountry, string[]]> = [
  ['MK', ['macedon', 'македон']], ['AL', ['albania', 'shqip']], ['RS', ['serbia', 'srbij', 'србиј']],
  ['XK', ['kosov']], ['ME', ['montenegro', 'crna gora']], ['BA', ['bosnia', 'herzegov', 'bosna']],
  ['HR', ['croat', 'hrvat']], ['BG', ['bulgar', 'българ']], ['GR', ['greece', 'hellen', 'ελλ']],
  ['RO', ['romania', 'român']],
];

/** Property records store a country name; the standalone page uses a code. */
export function resolveCountry(country: string | null | undefined): FinancingCountry | null {
  if (!country) return null;
  const upper = country.trim().toUpperCase();
  if ((FINANCING_COUNTRIES as readonly string[]).includes(upper)) return upper as FinancingCountry;
  if (upper === 'KS' || upper === 'XKX') return 'XK';
  const norm = country.trim().toLowerCase();
  return NAME_HINTS.find(([, needles]) => needles.some((n) => norm.includes(n)))?.[0] ?? null;
}
