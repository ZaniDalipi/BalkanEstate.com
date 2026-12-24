import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon } from '@/src/shared/icons';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { RedeemedCoupon } from '../../hooks/management/useAgentCouponRedeem';

/** The welcome after a coupon joined the agent to an agency, with a way to its page. */
const CouponRedeemedCard: React.FC<{ redeemed: RedeemedCoupon; onDone: () => void }> = ({ redeemed, onDone }) => {
  const { t } = useTranslation(['agencies', 'common']);
  const { expiresAt, listingsLimit } = redeemed.subscription;
  return (
    <div className="mb-4 p-4 bg-green-50 border-2 border-green-200 rounded-lg">
      <div className="flex items-start gap-3">
        <CheckCircleIcon className="w-6 h-6 text-green-600 flex-shrink-0" />
        <div className="flex-1">
          <h5 className="font-semibold text-green-800">{t('agencies:management.welcomeToAgency', 'Welcome to {{name}}!', { name: redeemed.agencyName })}</h5>
          <p className="text-sm text-green-700 mt-1">
            {t('agencies:management.proSubscriptionInfo', 'You now have a Pro subscription with {{listings}} listings, valid until {{date}}.', { listings: listingsLimit, date: expiresAt ? new Date(expiresAt).toLocaleDateString() : '' })}
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => { navigate(paths.agency(redeemed.agencyId)); onDone(); }}
              className="px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition-colors"
            >
              {t('agencies:management.viewAgency', 'View Agency')}
            </button>
            <button
              type="button"
              onClick={onDone}
              className="px-4 py-2 border border-green-600 text-green-700 text-sm font-semibold rounded-lg hover:bg-green-50 transition-colors"
            >
              {t('agencies:management.done', 'Done')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CouponRedeemedCard;
