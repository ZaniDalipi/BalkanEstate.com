import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** What each agent gets with a coupon. */
const AgentBenefitsNote: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { agentProductFromDB } = m;
  return (
    <div className="mt-4 pt-4 border-t border-neutral-100">
      <div className="bg-purple-50 rounded-lg p-3">
        <p className="text-xs text-purple-700">
          <strong>{t('management.agentBenefits', 'Agent Benefits:')}</strong> {t('management.agentBenefitsDesc', 'Each agent gets {{count}} active listings per month with their subscription coupon. Agents can use the agency promotion pool for featured listings.', { count: agentProductFromDB?.listingsLimit ?? 30 })}
        </p>
      </div>
    </div>
  );
};

export default AgentBenefitsNote;
