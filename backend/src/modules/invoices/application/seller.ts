import { AppError } from '../../../shared/http';
import type { Seller } from '../domain/invoice';
import { InvoiceSeller } from '../infrastructure/models/Invoice';

const ID = 'seller';

export const sellerDetails = async (): Promise<Seller | null> => (await InvoiceSeller.findById(ID).lean())?.seller ?? null;

/** Only new invoices change; one that was written stays as it is. */
export const saveSellerDetails = async (seller: Seller): Promise<Seller> => {
  await InvoiceSeller.replaceOne({ _id: ID }, { seller }, { upsert: true, runValidators: true });
  return seller;
};

export const requireSeller = async (): Promise<Seller> => {
  const seller = await sellerDetails();
  if (!seller) throw AppError.conflict('SELLER_MISSING', 'Enter your company and bank details first. They are printed on every invoice.');
  return seller;
};
