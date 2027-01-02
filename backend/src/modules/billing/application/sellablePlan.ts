import Product, { type IProduct } from '../infrastructure/models/Product';
import { AppError } from '../../../shared/http/coded';
import { isSellablePlan } from '../domain/plan';

/** The plan as it is on sale now. A product that does not exist is never made up from the request. */
export const sellablePlan = async (productId: string): Promise<IProduct> => {
  const product = await Product.findOne({ productId });
  if (!product || !isSellablePlan(product)) {
    throw new AppError(404, 'PLAN_NOT_AVAILABLE', 'This plan is not available. Please choose another one.', 'productId');
  }
  return product;
};
