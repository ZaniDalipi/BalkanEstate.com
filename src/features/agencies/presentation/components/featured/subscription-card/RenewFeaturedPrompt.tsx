import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** An expired or canceled plan: renew, and a tip. */
export const RenewFeaturedPrompt: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="mt-4 pt-4 border-t border-gray-200">
      <div className="bg-blue-50 rounded-lg p-4 border border-purple-200">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-neutral-800">
              <SoftIcon name="refresh" className="inline-block w-5 h-5 mr-1 align-[-4px]" />
              {t('agencies:featured.subscription.renewStatus', 'Renew Your Featured Status')}
            </p>
            <p className="text-xs text-neutral-600 mt-1">
              {t('agencies:featured.subscription.continueVisibility', 'Continue enjoying enhanced visibility and top placement in search results.')}
            </p>
          </div>
          <button
            onClick={onUpgrade}
            className="w-full sm:w-auto px-5 py-2.5 bg-primary text-white font-semibold rounded-lg hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2"
          >
            {t('agencies:featured.subscription.renewNow', 'Renew Now')}
          </button>
        </div>
      </div>

      {/* Pro Tip for expired subscriptions */}
      <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
        <p className="text-sm text-amber-800">
          <SoftIcon name="lightbulb" className="inline-block w-5 h-5 mr-1 align-[-4px]" />
          {t('agencies:featured.subscription.proTip', 'Pro Tip: Featured agencies get a featured badge and a place in the featured agencies showcase.')}
        </p>
      </div>
    </div>
  );
};
