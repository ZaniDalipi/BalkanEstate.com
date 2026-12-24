import React from 'react';
import { useTranslation } from 'react-i18next';
import { TicketIcon } from '@/src/shared/icons';
import { useAgentListingsLimit } from '../../hooks/management/useAgentListingsLimit';

/** What joining with an agency coupon gives the agent. */
const CouponBenefits: React.FC = () => {
  const { t } = useTranslation(['agencies', 'common']);
  const listingsLimit = useAgentListingsLimit();
  return (
    <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
      <div className="flex items-start gap-3">
        <TicketIcon className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <h5 className="font-semibold text-amber-800">{t('agencies:management.agentCouponBenefits', 'Agent Coupon Benefits')}</h5>
          <ul className="text-sm text-amber-700 mt-1 space-y-1">
            <li>• {t('agencies:management.benefitInstantJoin', 'Instantly join the agency (no approval needed)')}</li>
            <li>• {t('agencies:management.benefitProSubscription', 'Get a Pro subscription for 1 year')}</li>
            <li>• {t('agencies:management.benefitListings', 'Up to {{count}} active listings per month', { count: listingsLimit })}</li>
            <li>• {t('agencies:management.benefitBranding', 'Agency branding on your listings')}</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default CouponBenefits;
