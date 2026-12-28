import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { Product } from '../api/adminApi';

interface PlanListingFieldsProps { product: Product; onNumber: (field: keyof Product, value: string, min?: number) => void }

type Field = 'listingsLimit' | 'agencyListings' | 'privateListings';

const isPro = ({ productId }: Product) => /^(seller_)?pro_/.test(productId);
const isAgency = ({ productId }: Product) => /enterprise|agency_yearly/.test(productId);

/** How many listings a plan gives: on its own, to an agency, and privately inside one. The last two only for plans that
 * can have them; empty means the usual number. A yearly plan brings its own year to the agency, so it has no number for that. */
export const PlanListingFields: React.FC<PlanListingFieldsProps> = ({ product, onNumber }) => {
  const { t } = useTranslation(['admin']);
  const id = useId();
  const field = (name: Field, label: string, hint: string, min = 0) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
      <input id={`${id}-${name}`} type="number" inputMode="numeric" min={min} max={100_000} value={product[name] ?? ''} aria-describedby={`${id}-${name}-hint`}
        onChange={(event) => onNumber(name, event.target.value, min)}
        className="min-h-[44px] w-full rounded-lg border border-gray-300 px-3 text-lg font-semibold focus:border-transparent focus:ring-2 focus:ring-green-500" />
      <p id={`${id}-${name}-hint`} className="mt-1 text-xs text-gray-500">{hint}</p>
    </div>
  );
  return (
    <div className="mb-4 grid gap-4 rounded-lg border-2 border-green-300 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
      {field('listingsLimit', t('admin:pricing.form.listingsLimit', 'Listings Limit'),
        t('admin:pricing.form.listingsLimitHelp', 'Free: 3 online | Pro monthly: 30 a month | Pro yearly: 500 a year | Agency: 5,000 a year, shared'), -1)}
      {isPro(product) && !product.productId.includes('yearly') && field('agencyListings', t('admin:pricing.form.agencyListings', 'Adds to an agency'),
        t('admin:pricing.form.agencyListingsHelp', 'Added to the shared total while somebody with this plan is in an agency'))}
      {(isPro(product) || isAgency(product)) && field('privateListings', t('admin:pricing.form.privateListings', 'Private listings in an agency'),
        t('admin:pricing.form.privateListingsHelp', 'A month, as a private seller'))}
    </div>
  );
};
