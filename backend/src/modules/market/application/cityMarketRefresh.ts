import CityMarketData, { ICityMarketData } from '../infrastructure/models/CityMarketData';
import { Property } from '../../properties/models';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { askForJson, isClaudeConfigured, SITE_JOBS_ACCOUNT } from '../../ai';
import { recordCityPriceSample } from './cityPriceQuarterService';
import { CITY_RESEARCH_PRICES, COUNTRY_FALLBACK_RESEARCH } from '../domain/cityResearchPrices';
import { CITY_METADATA, FEATURED_CITIES } from '../domain/featuredCities';
import { getAuthoritativePrice } from './authoritativePrice';

interface CityDataFromAi {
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

const CITY_DATA_SCHEMA = {
  type: 'object',
  properties: {
    cities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          city: { type: 'string', description: 'The city name exactly as given.' },
          country: { type: 'string', description: 'The country name exactly as given.' },
          countryCode: { type: 'string' },
          avgPricePerSqm: { type: 'number', description: 'EUR, for-sale properties only, NOT rental prices.' },
          medianPrice: { type: 'number', description: 'EUR, for a 70sqm apartment for sale.' },
          priceGrowthYoY: { type: 'number', description: 'Percentage, can be negative.' },
          averageDaysOnMarket: { type: 'number' },
          demandScore: { type: 'number', description: '0-100, higher = more demand.' },
          rentalYield: { type: 'number', description: 'Percentage, 3-8.' },
          investmentScore: { type: 'number', description: '0-100, investment potential.' },
          topNeighborhoods: { type: 'array', items: { type: 'string' }, description: 'Three neighborhoods.' },
          marketTrend: { type: 'string', enum: ['rising', 'stable', 'declining'] },
          highlights: { type: 'array', items: { type: 'string' }, description: 'Three highlights.' },
        },
        required: [
          'city', 'country', 'countryCode', 'avgPricePerSqm', 'medianPrice', 'priceGrowthYoY', 'averageDaysOnMarket',
          'demandScore', 'rentalYield', 'investmentScore', 'topNeighborhoods', 'marketTrend', 'highlights',
        ],
        additionalProperties: false,
      },
    },
  },
  required: ['cities'],
  additionalProperties: false,
};

/**
 * Rough type-based figures to start a city off with, until the first refresh.
 */
function generateFallbackCityData(cityInfo: { city: string; country: string; countryCode: string }): CityDataFromAi {
  const metadata = CITY_METADATA[cityInfo.city] || { type: 'regional', tier: 3, neighborhoods: ['Center', 'Downtown', 'Suburb'] };

  // Use research-based price as the primary source
  const basePrice = CITY_RESEARCH_PRICES[cityInfo.city]
    ?? COUNTRY_FALLBACK_RESEARCH[cityInfo.country]
    ?? 900;

  const avgPricePerSqm = basePrice;
  const medianPrice = avgPricePerSqm * 70; // 70sqm apartment

  // Growth rates based on type
  let growth = 6; // Default stable
  if (metadata.type === 'coastal' || metadata.type === 'tourist') growth = 10;
  else if (metadata.type === 'capital' && metadata.tier === 1) growth = 12;
  else if (metadata.type === 'industrial') growth = 3;
  // No random jitter: these fallback figures are rough type-based estimates,
  // and randomising them made every reseed publish different "statistics".
  const priceGrowthYoY = growth;

  // Days on market (lower for better markets)
  const averageDaysOnMarket = metadata.tier === 1 ? 35 : metadata.tier === 2 ? 45 : 55;

  // Demand score
  const demandScore = metadata.tier === 1 ? 85 : metadata.tier === 2 ? 75 : 65;

  // Rental yield (higher for tourist/coastal)
  let rentalYield = 5.0;
  if (metadata.type === 'coastal' || metadata.type === 'tourist') rentalYield = 6.5;
  else if (metadata.type === 'capital') rentalYield = 4.5;


  // Investment score
  const investmentScore = Math.min(100, Math.max(55,
    Math.round((demandScore + priceGrowthYoY * 3 + rentalYield * 8) / 2)
  ));

  // Market trend
  let marketTrend: 'rising' | 'stable' | 'declining' = 'stable';
  if (priceGrowthYoY > 8) marketTrend = 'rising';
  else if (priceGrowthYoY < 3) marketTrend = 'declining';

  // Highlights based on city characteristics
  const highlights: string[] = [];
  if (metadata.type === 'capital') {
    highlights.push('Strong economic hub with diverse job market');
    highlights.push('Consistent demand from domestic and international buyers');
    highlights.push('Well-developed infrastructure and amenities');
  } else if (metadata.type === 'coastal' || metadata.type === 'tourist') {
    highlights.push('High tourism season drives rental income');
    highlights.push('Popular with international property investors');
    highlights.push('Strong short-term rental market potential');
  } else if (metadata.type === 'industrial') {
    highlights.push('Affordable entry point for investors');
    highlights.push('Growing industrial sector supports demand');
    highlights.push('Lower cost of living attracts young families');
  } else {
    highlights.push('Balanced market with steady appreciation');
    highlights.push('Good value compared to larger cities');
    highlights.push('Local demand from regional development');
  }

  return {
    city: cityInfo.city,
    country: cityInfo.country,
    countryCode: cityInfo.countryCode,
    avgPricePerSqm,
    medianPrice,
    priceGrowthYoY,
    averageDaysOnMarket,
    demandScore,
    rentalYield,
    investmentScore,
    topNeighborhoods: metadata.neighborhoods,
    marketTrend,
    highlights,
  };
}

/**
 * Fetch market data from Claude for a batch of cities
 * Uses a single API call to process multiple cities efficiently.
 * Returns nothing when Claude can't be reached: the cities then keep the figures
 * they have, instead of getting placeholder ones.
 * @param officialData - Optional map of "city,country" to official price data for use as anchors
 */
async function fetchCityDataFromAi(
  cities: Array<{ city: string; country: string; countryCode: string }>,
  officialData?: Record<string, { avgPricePerSqm: number; source: string }>,
): Promise<CityDataFromAi[]> {
  if (!isClaudeConfigured()) {
    apiLogger.warn('⚠️ ANTHROPIC_API_KEY is not configured. Keeping the market figures already stored.');
    return [];
  }

  const citiesList = cities.map(c => `${c.city}, ${c.country}`).join('; ');

  // Build official data anchoring note if available
  const officialAnchors = officialData
    ? Object.entries(officialData)
        .map(([key, d]) => {
          const [city] = key.split(',');
          return `Official cadastre data shows avg price of €${d.avgPricePerSqm}/m² for ${city.trim()} (source: ${d.source}).`;
        })
        .join(' ')
    : '';

  const prompt = `You are a real estate market analyst. Provide current 2025 real estate SALE market data for these Balkan cities: ${citiesList}
${officialAnchors ? `\nIMPORTANT OFFICIAL DATA ANCHORS — use these as your primary price references:\n${officialAnchors}\n` : ''}
For each city, provide realistic market data based on general economic trends, tourism, and typical Balkan real estate patterns. Return one entry per city.

Guidelines for avgPricePerSqm (for-sale prices only, NOT rental) — verified 2025 data:
- Albania: Tirana €2,200-2,600/sqm; Sarande €1,600-1,800/sqm; Vlore €1,400-1,600/sqm; Durres €1,300-1,500/sqm; smaller cities €700-1,000/sqm
- Serbia: Belgrade €2,300-2,700/sqm; Novi Sad €1,600-1,900/sqm; Nis €900-1,100/sqm; smaller cities €700-950/sqm
- Montenegro: Budva/Tivat/Kotor €3,000-3,800/sqm; Podgorica €2,000-2,300/sqm; Bar/Herceg Novi €2,000-2,600/sqm
- Croatia: Split €4,800-5,500/sqm; Dubrovnik €3,900-4,500/sqm; Zagreb/Zadar €3,000-3,400/sqm; Rijeka €2,300-2,700/sqm; smaller cities €1,100-1,800/sqm
- Bosnia: Sarajevo €1,250-1,450/sqm; Banja Luka €1,050-1,250/sqm; Mostar €1,000-1,200/sqm; smaller cities €800-1,000/sqm
- North Macedonia: Skopje €1,600-1,800/sqm; Ohrid €1,000-1,200/sqm; Bitola €800-900/sqm; smaller cities €700-800/sqm
- Bulgaria: Sofia €1,800-2,200/sqm; Varna €1,400-1,600/sqm; Plovdiv €1,300-1,500/sqm; coastal €1,100-1,300/sqm
- Romania: Cluj-Napoca €3,000-3,400/sqm; Bucharest €1,900-2,300/sqm; Brasov €1,700-1,900/sqm; smaller cities €1,000-1,500/sqm
- Kosovo: Prishtina €1,500-1,700/sqm; Prizren €800-900/sqm; smaller cities €600-750/sqm
- Greece: Athens €2,300-2,700/sqm; Rhodes/Chania €2,400-2,800/sqm; Thessaloniki €2,000-2,400/sqm; mainland cities €1,000-1,400/sqm
- Rising markets have 8-15% YoY growth
- Stable markets have 2-7% YoY growth
- Declining markets have -3% to 2% growth
- Return realistic neighborhood names for each city
- Highlights should mention key factors (tourism, economy, infrastructure, etc.)`;

  try {
    const { cities: data } = await askForJson<{ cities: CityDataFromAi[] }>(
      { feature: 'city market data', account: SITE_JOBS_ACCOUNT, content: prompt },
      CITY_DATA_SCHEMA,
    );
    apiLogger.info(`✅ Fetched market data for ${data.length} cities from Claude`);
    return data;
  } catch (error) {
    apiLogger.error('❌ Error fetching city data from Claude, keeping the stored figures:', error);
    return [];
  }
}

/**
 * Calculate market data from actual properties in the database
 * Used as fallback or supplement to the AI data
 */
async function calculateMarketDataFromProperties(city: string, country: string): Promise<Partial<ICityMarketData> | null> {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activeProperties = await Property.find({
      city,
      country,
      status: 'active',
      listingType: 'sale',
    });

    const soldProperties = await Property.find({
      city,
      country,
      status: 'sold',
      updatedAt: { $gte: thirtyDaysAgo },
    });

    const listingsCount = activeProperties.length;
    const soldLastMonth = soldProperties.length;

    // Price per m² is based only on active (for-sale) listings.
    // sqft field stores m² (despite the name). Filter unrealistic values (below €300 or above €7,500/m²).
    const MIN_PRICE_PER_SQM = 300;
    const MAX_PRICE_PER_SQM = 7500;
    const validPricesPerSqm = activeProperties
      .map(p => p.price / (p.sqft || 80))
      .filter(v => v >= MIN_PRICE_PER_SQM && v <= MAX_PRICE_PER_SQM);

    const avgPricePerSqm = validPricesPerSqm.length >= 3
      ? validPricesPerSqm.reduce((a, b) => a + b, 0) / validPricesPerSqm.length
      : null;

    const activeDays = activeProperties
      .filter(p => p.createdAt)
      .map(p => Math.floor((Date.now() - p.createdAt.getTime()) / (1000 * 60 * 60 * 24)));

    const averageDaysOnMarket = activeDays.length > 0
      ? activeDays.reduce((a, b) => a + b, 0) / activeDays.length
      : 45;

    return {
      ...(avgPricePerSqm !== null ? { listingAvgPricePerSqm: Math.round(avgPricePerSqm) } : {}),
      listingsCount,
      averageDaysOnMarket: Math.round(averageDaysOnMarket),
      soldLastMonth,
      dataSource: 'calculated',
    };
  } catch (error) {
    apiLogger.error(`Error calculating market data for ${city}:`, error);
    return null;
  }
}

/**
 * Update market data for all featured cities
 * This should be called twice per month (biweekly)
 */
export async function updateAllCityMarketData(): Promise<void> {
  apiLogger.info('🔄 Starting biweekly market data update for all featured cities...');

  // Give new cities their starting figures first: the refresh below only updates what Claude answers.
  await ensureAllFeaturedCitiesExist();

  // Process cities in batches of 10 to avoid token limits
  const BATCH_SIZE = 10;
  let updatedCount = 0;
  let failedCount = 0;

  for (let i = 0; i < FEATURED_CITIES.length; i += BATCH_SIZE) {
    const batch = FEATURED_CITIES.slice(i, i + BATCH_SIZE);

    apiLogger.info(`📊 Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(FEATURED_CITIES.length / BATCH_SIZE)}...`);

    try {
      const aiData = await fetchCityDataFromAi(batch);

      for (let j = 0; j < batch.length; j++) {
        const cityInfo = batch[j];
        const cityIndex = i + j; // Actual index in FEATURED_CITIES array

        try {
          const aiCityData = aiData.find(
            d => d.city === cityInfo.city && d.country === cityInfo.country
          );

          // Calculate actual market data from properties
          const calculatedData = await calculateMarketDataFromProperties(cityInfo.city, cityInfo.country);

          if (!aiCityData && !calculatedData) {
            apiLogger.warn(`⚠️ No data available for ${cityInfo.city}, ${cityInfo.country}`);
            failedCount++;
            continue;
          }

          // Always override avgPricePerSqm with authoritative research/BIS data — never trust the AI for prices
          const { avgPricePerSqm, officialSourceName, officialSourceUrl, basis } =
            await getAuthoritativePrice(cityInfo.city, cityInfo.country);

          // Merge: Claude provides market-wide metrics; calculated provides live listing stats.
          // avgPricePerSqm is always overridden by official/research price.
          // listingAvgPricePerSqm comes from active platform listings (when enough exist).
          const marketData: Partial<ICityMarketData> = {
            city: cityInfo.city,
            country: cityInfo.country,
            countryCode: cityInfo.countryCode,
            ...(aiCityData || {}),
            avgPricePerSqm,
            officialSourceName,
            officialSourceUrl,
            ...(calculatedData ? {
              listingsCount: calculatedData.listingsCount,
              soldLastMonth: calculatedData.soldLastMonth,
              averageDaysOnMarket: calculatedData.averageDaysOnMarket,
              ...(calculatedData.listingAvgPricePerSqm
                ? { listingAvgPricePerSqm: calculatedData.listingAvgPricePerSqm }
                : {}),
            } : {}),
            lastUpdated: new Date(),
            featured: true,
            displayOrder: cityIndex,
            // Without new AI figures the stored ones stay, and so does where they came from.
            ...(aiCityData ? { dataSource: 'claude' as const } : {}),
          };

          await CityMarketData.findOneAndUpdate(
            { city: cityInfo.city, country: cityInfo.country },
            marketData,
            { upsert: true, new: true }
          );

          // Add this reading to the city's quarterly price history (never throws).
          await recordCityPriceSample({
            city: cityInfo.city,
            country: cityInfo.country,
            countryCode: cityInfo.countryCode,
            pricePerSqm: avgPricePerSqm,
            rentalYield: typeof marketData.rentalYield === 'number' ? marketData.rentalYield : undefined,
            basis,
            source: officialSourceName,
          });

          updatedCount++;
          apiLogger.info(`✅ Updated market data for ${cityInfo.city}, ${cityInfo.country}`);
        } catch (error) {
          apiLogger.error(`❌ Failed to update ${cityInfo.city}:`, error);
          failedCount++;
        }
      }

      // Add delay between batches to respect rate limits
      if (i + BATCH_SIZE < FEATURED_CITIES.length) {
        await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second delay
      }
    } catch (error) {
      apiLogger.error(`❌ Batch processing failed:`, error);
      failedCount += batch.length;
    }
  }

  apiLogger.info(`✅ Market data update complete: ${updatedCount} updated, ${failedCount} failed`);
}

/**
 * Ensure every city in FEATURED_CITIES exists in the DB.
 * Missing ones are seeded with fallback data so the landing page
 * always shows a diverse mix of countries.
 */
let seedingRun: Promise<void> | null = null;

/**
 * Seed every city in FEATURED_CITIES that is missing. One run at a time:
 * start-up, the init routine and page requests all call this, and before it
 * was single-flight two of them could create the same city twice.
 */
export function ensureAllFeaturedCitiesExist(): Promise<void> {
  if (!seedingRun) {
    seedingRun = seedMissingFeaturedCities().finally(() => { seedingRun = null; });
  }
  return seedingRun;
}

async function seedMissingFeaturedCities(): Promise<void> {
  let seeded = 0;
  for (let i = 0; i < FEATURED_CITIES.length; i++) {
    const cityInfo = FEATURED_CITIES[i];
    const exists = await CityMarketData.exists({ city: cityInfo.city, country: cityInfo.country });
    if (exists) continue;

    const fallback = generateFallbackCityData(cityInfo);
    const { avgPricePerSqm, officialSourceName, officialSourceUrl } =
      await getAuthoritativePrice(cityInfo.city, cityInfo.country);
    // Upsert with $setOnInsert: atomic, so a record created meanwhile is left as it is.
    const result = await CityMarketData.updateOne(
      { city: cityInfo.city, country: cityInfo.country },
      {
        $setOnInsert: {
          ...fallback,
          city: cityInfo.city,
          country: cityInfo.country,
          avgPricePerSqm,
          officialSourceName,
          officialSourceUrl,
          listingsCount: 0,
          soldLastMonth: 0,
          priceGrowthMoM: +(fallback.priceGrowthYoY / 12).toFixed(1),
          lastUpdated: new Date(),
          dataSource: 'manual',
          featured: true,
          displayOrder: i,
        },
      },
      { upsert: true },
    );
    if (result.upsertedCount > 0) seeded++;
  }
  if (seeded > 0) {
    apiLogger.info(`🌱 Seeded ${seeded} missing featured cities with fallback data`);
  }
}
