import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

/** Why this user cannot create an agency yet, with the way forward (become an agent, or upgrade). */
const CreateEligibilityWarning: React.FC<{ reason?: string; isUserAgent: boolean }> = ({ reason, isUserAgent }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
      <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-xl">
        <div className="flex items-start gap-3">
          <SoftIcon name="warning" className="w-7 h-7 flex-shrink-0" />
          <div>
            <h4 className="font-bold text-amber-800 mb-1">
              {reason?.includes('agent')
                ? t('create.warnings.agentRequired', 'Agent Status Required')
                : t('create.warnings.proRequired', 'Pro Subscription Required')}
            </h4>
            <p className="text-sm text-amber-700 mb-3">{reason}</p>
            {!isUserAgent ? (
              <button
                type="button"
                onClick={() => {
                  navigate(paths.account('profile'));
                }}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-semibold rounded-lg hover:from-amber-600 hover:to-orange-600 transition-all"
              >
                {t('create.becomeAgent', 'Become an Agent First')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  navigate(paths.pricing());
                }}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-semibold rounded-lg hover:from-amber-600 hover:to-orange-600 transition-all"
              >
                {t('create.upgradeToPro', 'Upgrade to Pro')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateEligibilityWarning;
