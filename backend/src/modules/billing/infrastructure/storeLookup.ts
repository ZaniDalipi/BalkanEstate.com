import { getAppStoreService } from '../../../services/appStoreService';
import { getGooglePlayService } from '../../../services/googlePlayService';
import { AppError } from '../../../shared/http';
import { fromApple, fromGoogle, isComplete, type StorePurchase } from '../domain/storePurchase';

/** Asks the store itself about a purchase. */
/** Without the store's keys nothing can be checked, so nothing is given. */
const connected = <T>(service: () => T): T => {
  try {
    return service();
  } catch {
    throw new AppError(503, 'STORE_NOT_AVAILABLE', 'Purchases from the app stores cannot be checked right now. Please try again later.');
  }
};

export const askGoogle = async (storeProductId: string, purchaseToken: string): Promise<StorePurchase> => {
  const answer = await connected(getGooglePlayService).validateSubscription(storeProductId, purchaseToken);
  return complete(fromGoogle(answer, purchaseToken, storeProductId));
};

export const askApple = async (transactionId: string): Promise<StorePurchase> =>
  complete(fromApple(await connected(getAppStoreService).validateTransaction(transactionId)));

const complete = (purchase: StorePurchase): StorePurchase => {
  if (!isComplete(purchase)) throw AppError.badRequest('PURCHASE_NOT_VALID', 'The store does not know this purchase');
  return purchase;
};
