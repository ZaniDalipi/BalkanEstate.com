import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SEGMENT_OFF, SEGMENT_ON, SEGMENT_OPTION, SEGMENT_TRACK } from '../styles';
import { MarketsTab } from './MarketsTab';
import { ParticipantsTab } from './ParticipantsTab';
import { ReferralAnalyticsTab } from './ReferralAnalyticsTab';
import { TransactionsTab } from './TransactionsTab';
import { ValuationAnalyticsTab } from './ValuationAnalyticsTab';

const TABS = ['valuations', 'referrals', 'markets', 'participants', 'transactions'] as const;
type Tab = (typeof TABS)[number];
const LABELS: Record<Tab, string> = { valuations: 'Valuations', referrals: 'Referrals', markets: 'Markets', participants: 'Agents', transactions: 'Sales to verify' };

/** Admin → Valuation & Referral Intelligence. */
const ValuationIntelligencePanel: React.FC = () => {
  const { t } = useTranslation('valuation');
  const [tab, setTab] = useState<Tab>('valuations');
  return (
    <div className="space-y-5">
      <header>
        <h2 className="text-2xl font-bold text-neutral-900">{t('v2.admin.title', 'Valuation & Referral Intelligence')}</h2>
        <p className="mt-1 text-sm text-neutral-600">{t('v2.admin.subtitle', 'Coverage, evidence quality, referral funnel and revenue. No figure here is projected unless it says so.')}</p>
      </header>
      <div className={`flex flex-wrap gap-1 ${SEGMENT_TRACK}`} role="tablist">
        {TABS.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`${SEGMENT_OPTION} px-4 ${tab === k ? SEGMENT_ON : SEGMENT_OFF}`}>
            {t(`v2.admin.tabs.${k}`, LABELS[k])}
          </button>
        ))}
      </div>
      {tab === 'valuations' && <ValuationAnalyticsTab />}
      {tab === 'referrals' && <ReferralAnalyticsTab />}
      {tab === 'markets' && <MarketsTab />}
      {tab === 'participants' && <ParticipantsTab />}
      {tab === 'transactions' && <TransactionsTab />}
    </div>
  );
};

export default ValuationIntelligencePanel;
