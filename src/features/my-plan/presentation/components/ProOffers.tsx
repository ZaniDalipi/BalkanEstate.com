import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useProducts } from '@/src/features/pricing/hooks/usePricingData';
import { proOffers, type ProOffer } from '../../domain/proOffer';
import type { MyPlan } from '../../domain/plan';

const Offer: React.FC<{ offer: ProOffer }> = ({ offer: { period, listings, per, forAgency } }) => {
  const { t } = useTranslation(['myPlan']);
  return (
    <button type="button" onClick={() => navigate(paths.pricing())} className="min-h-[44px] rounded-lg border border-primary/20 bg-white p-4 text-left transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <span className="block font-semibold text-neutral-900">{period === 'month' ? t('myPlan:offer.monthly', 'Pro monthly') : t('myPlan:offer.yearly', 'Pro yearly')}</span>
      <span className="mt-1 block text-sm text-neutral-700">
        {per === 'month' ? t('myPlan:offer.perMonth', { defaultValue: 'Your own listings each month: {{number}}', number: listings }) : t('myPlan:offer.perYear', { defaultValue: 'Your own listings each year: {{number}}', number: listings })}
      </span>
      {forAgency > 0 && (
        <span className="block text-sm text-neutral-700">
          {period === 'month' ? t('myPlan:offer.agencyMonth', { defaultValue: 'More for your agency each paid month: {{number}}', number: forAgency }) : t('myPlan:offer.agencyYear', { defaultValue: 'More for your agency for the year: {{number}}', number: forAgency })}
        </span>
      )}
    </button>
  );
};

/** What Pro would add for this person. Shows nothing when the products cannot be read: the pricing page is one click away anyway. */
const ProOffers: React.FC<{ plan: MyPlan }> = ({ plan }) => {
  const { t } = useTranslation(['myPlan']);
  const { data: products = [] } = useProducts();
  const offers = proOffers(products, plan);
  if (offers.length === 0) return null;
  return (
    <section aria-labelledby="pro-offers" className="rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
      <h3 id="pro-offers" className="font-semibold text-neutral-900">{t('myPlan:offer.title', 'What you get with Pro')}</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{offers.map((offer) => <Offer key={offer.period} offer={offer} />)}</div>
    </section>
  );
};

export default ProOffers;
