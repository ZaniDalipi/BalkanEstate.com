import PaymentOrder from '../infrastructure/models/PaymentOrder';
import Subscription from '../infrastructure/models/Subscription';

/** One of the account's own payment orders, or null. */
export const ownOrder = (orderId: string, userId: unknown) => PaymentOrder.findOne({ orderId, userId }).lean();

export const subscriptionById = (id: unknown) => Subscription.findById(id).lean();
