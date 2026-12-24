import PriceHistory from '../infrastructure/models/PriceHistory';
import { cronLogger } from '../../../infrastructure/logging/logger';

/**
 * Record price change in history
 * Call this when a property price is updated
 */
export async function recordPriceChange(
  propertyId: string,
  newPrice: number,
  previousPrice?: number
): Promise<void> {
  try {
    let changeType: 'initial' | 'increase' | 'decrease' = 'initial';
    let percentageChange: number | undefined;

    if (previousPrice !== undefined && previousPrice !== newPrice) {
      changeType = newPrice > previousPrice ? 'increase' : 'decrease';
      percentageChange = Math.round(((newPrice - previousPrice) / previousPrice) * 100);
    }

    await PriceHistory.create({
      propertyId,
      price: newPrice,
      previousPrice,
      changeType,
      percentageChange,
      changedAt: new Date(),
    });

    cronLogger.info(`📊 Price history recorded: ${propertyId} - ${changeType} ${percentageChange ? `(${percentageChange}%)` : ''}`);
  } catch (error) {
    cronLogger.error('Error recording price history:', error);
  }
}
