import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import AskForMore from '@/src/features/usage/presentation/components/AskForMore';
import type { MyPlan, Side } from '../../domain/plan';
import ListingsLeft from './ListingsLeft';

/** Listings left: private and for the agency, side by side, each with "Request more" for who may ask. */
const MyListingsCard: React.FC<{ plan: MyPlan }> = ({ plan }) => {
  const { t } = useTranslation(['myPlan']);
  const { own, agency } = plan.listings;
  const inAgency = agency !== null;
  const sides: { key: string; name: string; side: Side }[] = [
    { key: 'own', name: inAgency ? t('myPlan:listings.private', 'As a private seller') : t('myPlan:listings.all', 'All your listings'), side: { of: 'own', amount: own } },
    ...(agency ? [{ key: 'agency', name: t('myPlan:listings.agency', { defaultValue: 'For {{name}}, shared by everybody', name: plan.membership?.name ?? '' }), side: { of: 'agency' as const, amount: agency } }] : []),
  ];

  return (
    <section aria-labelledby="my-listings-left" className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
      <h3 id="my-listings-left" className="flex items-center gap-3 font-semibold text-neutral-900">
        <SoftIcon name="home" className="h-9 w-9 flex-shrink-0" />
        {t('myPlan:listings.title', 'Listings you can post')}
      </h3>
      <div className={`mt-4 grid gap-4 ${inAgency ? 'sm:grid-cols-2' : ''}`}>
        {sides.map(({ key, name, side }) => (
          <div key={key} className="rounded-lg bg-neutral-50 p-3 sm:p-4">
            <p className="mb-2 text-sm font-semibold text-neutral-800">{name}</p>
            <ListingsLeft side={side} />
            <AskForMore name={side.of === 'own' ? 'listings' : 'agency_listings'} className="mt-3" />
          </div>
        ))}
      </div>
    </section>
  );
};

export default MyListingsCard;
