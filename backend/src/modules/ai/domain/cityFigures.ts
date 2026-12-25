/** Market figures of a city as a model estimates them, checked before they are stored. */
export interface CityFigures {
  city: string;
  country: string;
  countryCode: string;
  avgPricePerSqm: number;
  medianPrice: number;
  priceGrowthYoY: number;
  averageDaysOnMarket: number;
  demandScore: number;
  rentalYield: number;
  investmentScore: number;
  topNeighborhoods: string[];
  marketTrend: 'rising' | 'stable' | 'declining';
  highlights: string[];
}
export interface CityRef { city: string; country: string; countryCode: string }

type NumberField = 'avgPricePerSqm' | 'medianPrice' | 'priceGrowthYoY' | 'averageDaysOnMarket' | 'demandScore' | 'rentalYield' | 'investmentScore';
const BOUNDS: Record<NumberField, readonly [number, number]> = {
  avgPricePerSqm: [100, 20_000], medianPrice: [5_000, 2_000_000], priceGrowthYoY: [-50, 100], averageDaysOnMarket: [0, 1_000],
  demandScore: [0, 100], rentalYield: [0, 30], investmentScore: [0, 100],
};
const TRENDS = ['rising', 'stable', 'declining'] as const;
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object';
const words = (value: unknown): string[] => (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string').map((entry) => entry.trim().slice(0, 120)).filter(Boolean).slice(0, 5) : []);

/** One row for each asked city that has a sound answer; made-up cities and impossible numbers are dropped. */
export const readCityFigures = (answer: string, asked: CityRef[]): CityFigures[] => {
  const raw: unknown = JSON.parse(answer);
  if (!Array.isArray(raw)) throw new Error('The city figures are not a list');
  return asked.flatMap((place) => {
    const row = raw.filter(isRecord).find(({ city, country }) => city === place.city && country === place.country);
    const sound = row && (Object.keys(BOUNDS) as NumberField[]).every((field) => {
      const value = row[field];
      return typeof value === 'number' && value >= BOUNDS[field][0] && value <= BOUNDS[field][1];
    });
    if (!row || !sound) return [];
    const numbers = Object.fromEntries(Object.keys(BOUNDS).map((field) => [field, row[field]])) as Record<NumberField, number>;
    const marketTrend = TRENDS.find((trend) => trend === row.marketTrend) ?? 'stable';
    return [{ ...place, ...numbers, marketTrend, topNeighborhoods: words(row.topNeighborhoods), highlights: words(row.highlights) }];
  });
};
