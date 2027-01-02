import { escapeRegex } from '../../../shared/utils/escapeRegex';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { isAnswerLanguage, valuationOpinion, VISITORS_ACCOUNT } from '../../ai';
import type { EstimateInput } from '../domain/estimateInput';
import PropertyValuation, {
  IPropertyValuation,
  IComparableProperty,
  IValuationBreakdown,
} from '../infrastructure/models/PropertyValuation';
import { Property } from '../../properties/models';
import { CityMarketData } from '../../market/models';
import mongoose from 'mongoose';

interface ValuationInput extends EstimateInput {
  userId?: string;
  /** The address of a visitor without an account; their AI calls are counted by it. */
  visitor?: string;
}

interface AIValuationResponse {
  estimatedValue: number;
  valueLow: number;
  valueHigh: number;
  confidenceScore: number;
  breakdown: IValuationBreakdown;
  marketTrend: 'rising' | 'stable' | 'declining';
  aiInsights: string;
}

/**
 * Get comparable properties from the database
 */
async function getComparableProperties(
  city: string,
  country: string,
  propertyType: string,
  sqft: number,
  beds: number
): Promise<IComparableProperty[]> {
  const sqftRange = sqft * 0.3; // 30% range
  const bedsRange = 1;

  const comparables = await Property.find({
    city: { $regex: new RegExp(`^${escapeRegex(city)}$`, 'i') },
    country: { $regex: new RegExp(`^${escapeRegex(country)}$`, 'i') },
    propertyType,
    status: { $in: ['active', 'sold'] },
    sqft: { $gte: sqft - sqftRange, $lte: sqft + sqftRange },
    beds: { $gte: Math.max(0, beds - bedsRange), $lte: beds + bedsRange },
  })
    .sort({ soldAt: -1, updatedAt: -1 })
    .limit(5)
    .lean();

  return comparables.map(prop => ({
    address: prop.address,
    city: prop.city,
    price: prop.price,
    sqft: prop.sqft,
    pricePerSqm: Math.round(prop.price / prop.sqft),
    beds: prop.beds ?? 0,
    baths: prop.baths ?? 0,
    propertyType: prop.propertyType,
    soldDate: prop.soldAt,
  }));
}

/**
 * Get market data for the city
 */
async function getMarketData(city: string, country: string) {
  const marketData = await CityMarketData.findOne({
    city: { $regex: new RegExp(`^${escapeRegex(city)}$`, 'i') },
    country: { $regex: new RegExp(`^${escapeRegex(country)}$`, 'i') },
  }).lean();

  return marketData;
}

/**
 * Calculate base valuation from comparables and market data
 */
function calculateBaseValuation(
  sqft: number,
  comparables: IComparableProperty[],
  marketData: any
): { baseValue: number; avgPricePerSqm: number } {
  let avgPricePerSqm: number;

  if (comparables.length > 0) {
    // Calculate weighted average from comparables
    const totalPricePerSqm = comparables.reduce((sum, comp) => sum + comp.pricePerSqm, 0);
    avgPricePerSqm = totalPricePerSqm / comparables.length;
  } else if (marketData?.avgPricePerSqm) {
    // Fall back to market data
    avgPricePerSqm = marketData.avgPricePerSqm;
  } else {
    // Default fallback for Balkan region (average)
    avgPricePerSqm = 1500; // EUR per sqm
  }

  return {
    baseValue: Math.round(sqft * avgPricePerSqm),
    avgPricePerSqm: Math.round(avgPricePerSqm),
  };
}

/**
 * Calculate adjustment factors for various property characteristics
 */
function calculateAdjustments(input: ValuationInput, baseValue: number): IValuationBreakdown {
  const adjustments: IValuationBreakdown = {
    baseValue,
    locationAdjustment: 0,
    conditionAdjustment: 0,
    amenitiesAdjustment: 0,
    marketTrendAdjustment: 0,
    sizeAdjustment: 0,
    ageAdjustment: 0,
  };

  // Condition adjustment (-20% to +10%)
  const conditionMultipliers: Record<string, number> = {
    'new': 0.10,
    'excellent': 0.05,
    'good': 0,
    'fair': -0.10,
    'needs-renovation': -0.20,
  };
  if (input.condition) {
    adjustments.conditionAdjustment = Math.round(baseValue * (conditionMultipliers[input.condition] || 0));
  }

  // View type adjustment (-5% to +15%)
  const viewMultipliers: Record<string, number> = {
    'sea': 0.15,
    'mountain': 0.10,
    'park': 0.08,
    'city': 0.05,
    'garden': 0.03,
    'street': -0.05,
  };
  if (input.viewType) {
    adjustments.locationAdjustment = Math.round(baseValue * (viewMultipliers[input.viewType] || 0));
  }

  // Amenities adjustment
  let amenitiesMultiplier = 0;
  if (input.hasBalcony) amenitiesMultiplier += 0.02;
  if (input.hasGarden) amenitiesMultiplier += 0.05;
  if (input.hasElevator) amenitiesMultiplier += 0.03;
  if (input.hasParking) amenitiesMultiplier += 0.04;
  if (input.hasPool) amenitiesMultiplier += 0.08;
  if (input.furnishing === 'furnished') amenitiesMultiplier += 0.05;
  if (input.furnishing === 'semi-furnished') amenitiesMultiplier += 0.02;
  adjustments.amenitiesAdjustment = Math.round(baseValue * amenitiesMultiplier);

  // Energy rating adjustment (-5% to +5%)
  const energyMultipliers: Record<string, number> = {
    'A+': 0.05,
    'A': 0.04,
    'B': 0.02,
    'C': 0,
    'D': -0.02,
    'E': -0.03,
    'F': -0.04,
    'G': -0.05,
  };
  if (input.energyRating) {
    adjustments.amenitiesAdjustment += Math.round(baseValue * (energyMultipliers[input.energyRating] || 0));
  }

  // Age adjustment (newer = better, up to -15% for very old)
  if (input.yearBuilt) {
    const currentYear = new Date().getFullYear();
    const age = currentYear - input.yearBuilt;
    if (age <= 2) {
      adjustments.ageAdjustment = Math.round(baseValue * 0.05);
    } else if (age <= 10) {
      adjustments.ageAdjustment = 0;
    } else if (age <= 30) {
      adjustments.ageAdjustment = Math.round(baseValue * -0.05);
    } else if (age <= 50) {
      adjustments.ageAdjustment = Math.round(baseValue * -0.10);
    } else {
      adjustments.ageAdjustment = Math.round(baseValue * -0.15);
    }
  }

  // Floor number adjustment for apartments
  if (input.propertyType === 'apartment' && input.floorNumber !== undefined && input.totalFloors) {
    if (input.floorNumber === 0) {
      // Ground floor - slight discount
      adjustments.locationAdjustment += Math.round(baseValue * -0.03);
    } else if (input.floorNumber === input.totalFloors) {
      // Top floor - premium (unless no elevator)
      adjustments.locationAdjustment += Math.round(baseValue * (input.hasElevator ? 0.05 : -0.02));
    } else if (input.floorNumber >= input.totalFloors - 2) {
      // Higher floors - slight premium
      adjustments.locationAdjustment += Math.round(baseValue * 0.02);
    }
  }

  return adjustments;
}

/**
 * Generate AI-powered property valuation insights
 */
async function generateAIValuationInsights(
  input: ValuationInput,
  baseValue: number,
  adjustments: IValuationBreakdown,
  comparables: IComparableProperty[],
  marketData: any
): Promise<AIValuationResponse> {
  const totalValue = baseValue +
    adjustments.locationAdjustment +
    adjustments.conditionAdjustment +
    adjustments.amenitiesAdjustment +
    adjustments.marketTrendAdjustment +
    adjustments.sizeAdjustment +
    adjustments.ageAdjustment;

  const language = isAnswerLanguage(input.language) ? input.language : 'English';

  const { userId, visitor, language: _language, ...property } = input;
  const facts = {
    property,
    market: {
      avgPricePerSqm: marketData?.avgPricePerSqm,
      trend: marketData?.marketTrend,
      demandScore: marketData?.demandScore,
      averageDaysOnMarket: marketData?.averageDaysOnMarket,
    },
    comparables: comparables.map(({ price, sqft, pricePerSqm, beds, baths }) => ({ price, sqft, pricePerSqm, beds, baths })),
    baseValue,
  };

  try {
    const opinion = await valuationOpinion(userId ?? VISITORS_ACCOUNT, language, totalValue, facts);
    return { ...opinion, breakdown: adjustments };
  } catch (error) {
    propertyLogger.warn(`AI valuation not available, using calculated values: ${error instanceof Error ? error.message : String(error)}`);

    // Fallback to calculated values
    const variance = totalValue * 0.1;
    return {
      estimatedValue: totalValue,
      valueLow: Math.round(totalValue - variance),
      valueHigh: Math.round(totalValue + variance),
      confidenceScore: comparables.length > 2 ? 75 : comparables.length > 0 ? 60 : 45,
      breakdown: adjustments,
      marketTrend: marketData?.marketTrend || 'stable',
      aiInsights: generateFallbackInsights(input, totalValue, marketData, language),
    };
  }
}

/**
 * Generate fallback insights when AI is unavailable
 */
function generateFallbackInsights(
  input: ValuationInput,
  totalValue: number,
  marketData: any,
  language: string
): string {
  const pricePerSqm = Math.round(totalValue / input.sqft);

  // English fallback
  let insights = `Based on similar properties in ${input.city}, this ${input.propertyType} is valued at approximately €${totalValue.toLocaleString()}. `;
  insights += `At €${pricePerSqm}/m², this is ${marketData?.avgPricePerSqm && pricePerSqm > marketData.avgPricePerSqm ? 'above' : 'near'} the area average. `;

  if (marketData?.marketTrend === 'rising') {
    insights += 'The local market is trending upward, which may support price appreciation.';
  } else if (marketData?.marketTrend === 'declining') {
    insights += 'The local market is cooling, so pricing competitively is recommended.';
  } else {
    insights += 'The market is stable, making this a good time to list.';
  }

  return insights;
}

/**
 * Create a property valuation
 */
export async function createPropertyValuation(input: ValuationInput): Promise<IPropertyValuation> {
  // Get market data and comparables
  const [marketData, comparables] = await Promise.all([
    getMarketData(input.city, input.country),
    getComparableProperties(input.city, input.country, input.propertyType, input.sqft, input.beds),
  ]);

  // Calculate base valuation
  const { baseValue } = calculateBaseValuation(input.sqft, comparables, marketData);

  // Calculate adjustments
  const adjustments = calculateAdjustments(input, baseValue);

  // Generate AI insights
  const aiValuation = await generateAIValuationInsights(
    input,
    baseValue,
    adjustments,
    comparables,
    marketData
  );

  // Create valuation record
  const valuation = new PropertyValuation({
    userId: input.userId ? new mongoose.Types.ObjectId(input.userId) : undefined,
    address: input.address,
    city: input.city,
    country: input.country,
    lat: input.lat,
    lng: input.lng,
    propertyType: input.propertyType,
    sqft: input.sqft,
    beds: input.beds,
    baths: input.baths,
    yearBuilt: input.yearBuilt,
    condition: input.condition,
    hasBalcony: input.hasBalcony,
    hasGarden: input.hasGarden,
    hasElevator: input.hasElevator,
    hasParking: input.hasParking,
    hasPool: input.hasPool,
    floorNumber: input.floorNumber,
    totalFloors: input.totalFloors,
    viewType: input.viewType,
    energyRating: input.energyRating,
    furnishing: input.furnishing,
    estimatedValue: aiValuation.estimatedValue,
    valueLow: aiValuation.valueLow,
    valueHigh: aiValuation.valueHigh,
    pricePerSqm: Math.round(aiValuation.estimatedValue / input.sqft),
    confidenceScore: aiValuation.confidenceScore,
    breakdown: aiValuation.breakdown,
    comparables,
    marketTrend: aiValuation.marketTrend,
    avgDaysOnMarket: marketData?.averageDaysOnMarket || 0,
    demandScore: marketData?.demandScore || 50,
    aiInsights: aiValuation.aiInsights,
    dataSource: 'ai',
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
  });

  await valuation.save();

  return valuation;
}

/**
 * Get valuation history for a user
 */
export async function getUserValuations(userId: string, limit = 10) {
  return PropertyValuation.find({ userId: new mongoose.Types.ObjectId(userId) })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
}

/**
 * Get a specific valuation by ID
 */
export async function getValuationById(valuationId: string) {
  return PropertyValuation.findById(valuationId).lean();
}

/**
 * Get valuation statistics for a city
 */
export async function getCityValuationStats(city: string, country: string) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const stats = await PropertyValuation.aggregate([
    {
      $match: {
        city: { $regex: new RegExp(`^${escapeRegex(city)}$`, 'i') },
        country: { $regex: new RegExp(`^${escapeRegex(country)}$`, 'i') },
        createdAt: { $gte: thirtyDaysAgo },
      },
    },
    {
      $group: {
        _id: '$propertyType',
        count: { $sum: 1 },
        avgValue: { $avg: '$estimatedValue' },
        avgPricePerSqm: { $avg: '$pricePerSqm' },
        avgConfidence: { $avg: '$confidenceScore' },
      },
    },
  ]);

  return stats;
}
