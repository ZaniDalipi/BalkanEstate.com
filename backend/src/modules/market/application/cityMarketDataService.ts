import { escapeRegex } from '../../../shared/utils/escapeRegex';
import { dedupeCities } from '../domain/cityDedupe';
import CityMarketData, { ICityMarketData } from '../infrastructure/models/CityMarketData';
import { Property } from '../../properties/models';
import { FlattenMaps } from 'mongoose';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { resolveCityPhotos, placeKey, ResolvedCityPhoto, CityPhotoSource } from './cityPhotoService';
import { FEATURED_CITIES } from '../domain/featuredCities';
import { ensureAllFeaturedCitiesExist } from './cityMarketRefresh';
import { getAuthoritativePrice } from './authoritativePrice';

// Type for lean documents (plain objects without Mongoose methods)
export type CityMarketDataLean = FlattenMaps<ICityMarketData> & { _id: string };

/**
 * A city as the API returns it: the stored row plus the *resolved* photo, whose
 * source may be another collection entirely (`city-gallery`,
 * `villa-destination`) and so cannot reuse the document's narrower field.
 */
export type CityMarketDataResponse = Omit<CityMarketDataLean, 'imageSource'> & {
  imageSource?: CityPhotoSource;
  imageCredit?: string;
};

/**
 * Get live city stats from the Property collection for a city.
 * Always current — does not depend on scheduled updates.
 * Returns listing counts AND the avg price per m² from active for-sale listings.
 */
async function getLiveCityStats(city: string, country: string): Promise<{
  listingsCount: number;
  soldLastMonth: number;
  listingAvgPricePerSqm?: number;
}> {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const cityRegex = { $regex: new RegExp(`^${escapeRegex(city)}$`, 'i') };
    const countryRegex = { $regex: new RegExp(`^${escapeRegex(country)}$`, 'i') };

    const [activeProperties, soldLastMonth] = await Promise.all([
      Property.find({ city: cityRegex, country: countryRegex, status: 'active', listingType: 'sale' }, { price: 1, sqft: 1 }).lean(),
      Property.countDocuments({ city: cityRegex, country: countryRegex, status: 'sold', updatedAt: { $gte: thirtyDaysAgo } }),
    ]);

    const listingsCount = activeProperties.length;

    const MIN_PRICE_PER_SQM = 300;
    const MAX_PRICE_PER_SQM = 7500;
    // sqft field stores m² (despite the name — frontend always displays it as m²)
    const validPrices = activeProperties
      .map((p: { price: number; sqft?: number }) => p.price / (p.sqft || 80))
      .filter((v: number) => v >= MIN_PRICE_PER_SQM && v <= MAX_PRICE_PER_SQM);

    const listingAvgPricePerSqm = validPrices.length >= 3
      ? Math.round(validPrices.reduce((a: number, b: number) => a + b, 0) / validPrices.length)
      : undefined;

    return { listingsCount, soldLastMonth, listingAvgPricePerSqm };
  } catch (error) {
    apiLogger.error(`Error getting live city stats for ${city}:`, error);
    return { listingsCount: 0, soldLastMonth: 0 };
  }
}

/**
 * Attach each city's resolved photo (admin override → City Gallery → Villa
 * Destination → auto-seeded) to rows on their way out of the API.
 *
 * Batched: one resolution pass for the whole list, not one per city.
 */
async function withResolvedPhotos(cities: CityMarketDataLean[]): Promise<CityMarketDataResponse[]> {
  if (cities.length === 0) return cities;

  let photos: Map<string, ResolvedCityPhoto>;
  try {
    photos = await resolveCityPhotos(cities.map(c => ({ city: c.city, country: c.country })));
  } catch (error) {
    // A photo is decoration; market data is the point. Serve the rows as-is
    // and let the frontend fall back to its own image chain.
    apiLogger.error('Failed to resolve city photos:', error);
    return cities;
  }

  return cities.map(city => {
    const photo = photos.get(placeKey(city.city, city.country));
    if (!photo) return city;
    return {
      ...city,
      imageUrl: photo.imageUrl,
      imageSource: photo.source,
      ...(photo.credit ? { imageCredit: photo.credit } : {}),
    };
  });
}

/**
 * Get featured city recommendations with live listing counts
 */
export async function getFeaturedCities(limit: number = 12): Promise<CityMarketDataResponse[]> {
  try {
    const cities = dedupeCities(
      await CityMarketData.find({ featured: true })
        .sort({ displayOrder: 1 })
        .limit(limit)
        .lean<CityMarketDataLean[]>(),
    );

    // If the DB has fewer featured cities than the canonical list, seed the
    // missing ones in the background (self-healing). Counted in the DB, not
    // in this page: a page of 12 is always "fewer than 89".
    const featuredCount = await CityMarketData.countDocuments({ featured: true });
    if (featuredCount < FEATURED_CITIES.length) {
      ensureAllFeaturedCitiesExist().catch(err =>
        apiLogger.error('Background city seed failed:', err)
      );
    }

    // Enrich each city with live stats and override avgPricePerSqm with authoritative data
    const enrichedCities = await Promise.all(
      cities.map(async (city) => {
        const [liveStats, priceData] = await Promise.all([
          getLiveCityStats(city.city, city.country),
          getAuthoritativePrice(city.city, city.country),
        ]);
        return {
          ...city,
          avgPricePerSqm: priceData.avgPricePerSqm,
          officialSourceName: priceData.officialSourceName,
          officialSourceUrl: priceData.officialSourceUrl,
          listingsCount: liveStats.listingsCount,
          soldLastMonth: liveStats.soldLastMonth,
          ...(liveStats.listingAvgPricePerSqm !== undefined
            ? { listingAvgPricePerSqm: liveStats.listingAvgPricePerSqm }
            : {}),
        };
      })
    );

    return await withResolvedPhotos(enrichedCities);
  } catch (error) {
    apiLogger.error('Error fetching featured cities:', error);
    return [];
  }
}

/**
 * Get city recommendations by country with live listing counts
 */
export async function getCitiesByCountry(country: string): Promise<CityMarketDataResponse[]> {
  try {
    const cities = dedupeCities(
      await CityMarketData.find({ country })
        .sort({ demandScore: -1, avgPricePerSqm: 1 })
        .lean<CityMarketDataLean[]>(),
    );

    // Enrich each city with live stats and override avgPricePerSqm with authoritative data
    const enrichedCities = await Promise.all(
      cities.map(async (city) => {
        const [liveStats, priceData] = await Promise.all([
          getLiveCityStats(city.city, city.country),
          getAuthoritativePrice(city.city, city.country),
        ]);
        return {
          ...city,
          avgPricePerSqm: priceData.avgPricePerSqm,
          officialSourceName: priceData.officialSourceName,
          officialSourceUrl: priceData.officialSourceUrl,
          listingsCount: liveStats.listingsCount,
          soldLastMonth: liveStats.soldLastMonth,
          ...(liveStats.listingAvgPricePerSqm !== undefined
            ? { listingAvgPricePerSqm: liveStats.listingAvgPricePerSqm }
            : {}),
        };
      })
    );

    return await withResolvedPhotos(enrichedCities);
  } catch (error) {
    apiLogger.error(`Error fetching cities for ${country}:`, error);
    return [];
  }
}

/**
 * Get market data for a specific city with live listing counts
 */
export async function getCityMarketData(city: string, country: string): Promise<CityMarketDataResponse | null> {
  try {
    const data = await CityMarketData.findOne({ city, country }).lean<CityMarketDataLean>();

    if (!data) {
      return null;
    }

    // Enrich with live stats and override avgPricePerSqm with authoritative data
    const [liveStats, priceData] = await Promise.all([
      getLiveCityStats(city, country),
      getAuthoritativePrice(city, country),
    ]);
    const enriched = {
      ...data,
      avgPricePerSqm: priceData.avgPricePerSqm,
      officialSourceName: priceData.officialSourceName,
      officialSourceUrl: priceData.officialSourceUrl,
      listingsCount: liveStats.listingsCount,
      soldLastMonth: liveStats.soldLastMonth,
      ...(liveStats.listingAvgPricePerSqm !== undefined
        ? { listingAvgPricePerSqm: liveStats.listingAvgPricePerSqm }
        : {}),
    };

    const [withPhoto] = await withResolvedPhotos([enriched]);
    return withPhoto;
  } catch (error) {
    apiLogger.error(`Error fetching market data for ${city}:`, error);
    return null;
  }
}
