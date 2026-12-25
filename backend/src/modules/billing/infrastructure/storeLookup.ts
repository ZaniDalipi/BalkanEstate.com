import { getAppStoreService } from '../../../services/appStoreService';
import { getGooglePlayService } from '../../../services/googlePlayService';
import { AppError } from '../../../shared/http';
import { fromApple, fromGoogle, isComplete, type StorePurchase } from '../domain/storePurchase';

/** Asks the store itself about a purchase. */
export const askGoogle = async (storeProductId: string, purchaseToken: string): Promise<StorePurchase> => {
  const answer = await getGooglePlayService().validateSubscription(storeProductId, purchaseToken);
  return complete(fromGoogle(answer, purchaseToken, storeProductId));
};

export const askApple = async (transactionId: string): Promise<StorePurchase> =>
  complete(fromApple(await getAppStoreService().validateTransaction(transactionId)));

const complete = (purchase: StorePurchase): StorePurchase => {
  if (!isComplete(purchase)) throw AppError.badRequest('PURCHASE_NOT_VALID', 'The store does not know this purchase');
  return purchase;
};
