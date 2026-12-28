import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { canAskForMore, isNearlyUsedUp, type MyPlan, type Side } from '../../domain/plan';
import ListingsLeft from './ListingsLeft';
import RequestMoreDialog from './RequestMoreDialog';

/** Listings left: private and for the agency, side by side. */
const MyListingsCard: React.FC<{ plan: MyPlan }> = ({ plan }) => {
  const { t } = useTranslation(['myPlan']);
  const [asking, setAsking] = useState(false);
  const { own, agency } = plan.listings;
  const inAgency = agency !== null;
  const sides: { key: string; name: string; side: Side }[] = [
    { key: 'own', name: inAgency ? t('myPlan:listings.private', 'As a private seller') : t('myPlan:listings.all', 'All your listings'), side: { of: 'own', amount: own } },
    ...(agency ? [{ key: 'agency', name: t('myPlan:listings.agency', { defaultValue: 'For {{name}}, shared by everybody', name: plan.membership?.name ?? '' }), side: { of: 'agency' as const, amount: agency } }] : []),
  ];
  // In an agency only the people who run it ask for more of its total
  const mayAsk = sides.some(({ side }) => canAskForMore(side) && isNearlyUsedUp(side) && (side.of === 'own' || plan.membership?.standing === 'owner'));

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
          </div>
        ))}
      </div>
      {mayAsk && (
        <button type="button" onClick={() => setAsking(true)}
          className="mt-4 min-h-[44px] w-full rounded-lg border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-100">
          {t('myPlan:actions.request_more', 'Ask for more listings')}
        </button>
      )}
      {asking && <RequestMoreDialog onClose={() => setAsking(false)} />}
    </section>
  );
};

export default MyListingsCard;
