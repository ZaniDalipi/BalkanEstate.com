import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAgencyReferrals, useAgentInbox } from '../../hooks/useReferrals';
import { SEGMENT_OFF, SEGMENT_ON, SEGMENT_OPTION, SEGMENT_TRACK, SHIMMER } from '../styles';
import { ParticipationCard } from './ParticipationCard';
import { ReferralCard } from './ReferralCard';

type Tab = 'mine' | 'agency';

/** Agency dashboard → Seller opportunities. */
const SellerOpportunitiesSection: React.FC<{ agencyId: string }> = ({ agencyId }) => {
  const { t } = useTranslation('valuation');
  const [tab, setTab] = useState<Tab>('mine');
  const mine = useAgentInbox();
  const agency = useAgencyReferrals(agencyId);
  const agencyAllowed = !agency.isError; // 403 for agents who are not agency admins
  const q = tab === 'mine' ? mine : agency;
  const items = q.data ?? [];

  return (
    <div className="space-y-5">
      <header>
        <h2 className="text-2xl font-bold text-neutral-900">{t('v2.opportunities.title', 'Seller opportunities')}</h2>
        <p className="mt-1 text-sm text-neutral-600">{t('v2.opportunities.subtitle', 'Consultation requests from homeowners who valued their property and chose you.')}</p>
      </header>
      <ParticipationCard />
      {agencyAllowed && (
        <div className={`inline-grid grid-cols-2 gap-1 ${SEGMENT_TRACK}`} role="tablist">
          {(['mine', 'agency'] as Tab[]).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`${SEGMENT_OPTION} px-4 ${tab === k ? SEGMENT_ON : SEGMENT_OFF}`}>
              {k === 'mine' ? t('v2.opportunities.mine', 'Assigned to me') : t('v2.opportunities.agency', 'Whole agency')}
            </button>
          ))}
        </div>
      )}
      {q.isLoading && <div className="space-y-3"><div className={`h-36 ${SHIMMER}`} /><div className={`h-36 ${SHIMMER}`} /></div>}
      {q.isError && tab === 'mine' && <p role="alert" className="text-sm text-red-700">{t('v2.opportunities.errors.load', 'Could not load requests. Please try again.')}</p>}
      {!q.isLoading && !q.isError && items.length === 0 && (
        <p className="rounded-2xl bg-white/60 p-6 text-center text-sm text-neutral-600 ring-1 ring-slate-900/5">{t('v2.opportunities.empty', 'No requests yet. When a homeowner chooses you, the request appears here.')}</p>
      )}
      {items.length > 0 && <ul className="space-y-3">{items.map((r) => <ReferralCard key={r.id} referral={r} />)}</ul>}
    </div>
  );
};

export default SellerOpportunitiesSection;
