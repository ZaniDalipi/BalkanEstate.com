/**
 * City insights / historical data types
 * Shared between backend response shape and frontend consumption.
 */

export interface QuarterlyPricePoint {
  period: string; // "2024-Q3"
  year: number;
  quarter: number;
  pricePerSqm: number;
  indexValue: number;
  transactionVolume?: number;
  /** True when BalkanEstate recorded this quarter's price itself; false when estimated. */
  recorded?: boolean;
  /** Number of price readings behind a recorded quarter. */
  sampleCount?: number;
  /** False while a recorded quarter is still running. */
  complete?: boolean;
}

export interface CityPriceHistory {
  city: string;
  country: string;
  countryCode: string;
  history: QuarterlyPricePoint[];
  dataSource: 'bis' | 'estimated';
  /** How many quarters in `history` were recorded by BalkanEstate. */
  recordedQuarters?: number;
  bisSeriesId: string | null;
  fredUrl: string | null;
  lastUpdated: string;
}

export interface EconomicIndicators {
  country: string;
  countryCode: string;
  gdpGrowthYoY: number | null;
  inflationCPI: number | null;
  populationTotal: number | null;
  gniPerCapitaUSD: number | null;
  lendingRate: number | null;
  unemploymentRate: number | null;
  lastUpdated: string;
  sourceUrl: string;
}
