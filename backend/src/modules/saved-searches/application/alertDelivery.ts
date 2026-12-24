import { cronLogger } from '../../../infrastructure/logging/logger';
import { Notification } from '../../notifications/models';
import { sendPushToUser } from '../../notifications';

// All tiers can receive saved-search and price alerts — free users included.
// Subscription gate only controls how many searches a user can save, not whether they get notified.
export const ALERT_ELIGIBLE_TIERS = ['free', 'buyer', 'pro', 'agency_owner', 'agency_agent'];

export const ALERT_ELIGIBLE_STATUSES = ['active', 'trial', 'grace', 'pending_cancellation'];

export async function sendNewListingPush(userId: string, searchName: string, propertyId: string, propertyTitle: string, count: number): Promise<void> {
  try {
    // Title = saved search name so users know which alert fired
    const title = searchName;
    const message = count === 1
      ? `1 new listing: "${propertyTitle}"`
      : `${count} new listings match your search`;
    const notification = await Notification.create({
      userId,
      type: 'new_listing',
      title,
      message,
      priority: 'high',
      data: { actionUrl: `/property/${propertyId}`, propertyId, searchName, count },
    });
    sendPushToUser(userId, notification).catch(() => {});
  } catch (err) {
    cronLogger.error('Failed to send new listing push notification:', err);
  }
}

export async function sendPriceChangePush(userId: string, propertyId: string, propertyTitle: string, previousPrice: number, newPrice: number, percentageChange: number, isPriceDrop: boolean): Promise<void> {
  try {
    const type = isPriceDrop ? 'price_drop' : 'price_increase';
    const title = isPriceDrop ? 'Price reduced!' : 'Price updated';
    const message = isPriceDrop
      ? `${propertyTitle} dropped ${percentageChange}% to €${newPrice.toLocaleString()}`
      : `${propertyTitle} increased ${percentageChange}% to €${newPrice.toLocaleString()}`;
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      priority: isPriceDrop ? 'high' : 'normal',
      data: { actionUrl: `/property/${propertyId}`, propertyId, previousPrice, newPrice },
    });
    sendPushToUser(userId, notification).catch(() => {});
  } catch (err) {
    cronLogger.error('Failed to send price change push notification:', err);
  }
}
