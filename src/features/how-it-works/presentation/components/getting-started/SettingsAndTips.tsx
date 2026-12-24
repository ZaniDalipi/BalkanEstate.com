import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { SoftIcon } from '@/src/shared/illustrations';

/** Getting started, step 6 and the quick tips. */
const SettingsAndTips: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* Step 6: Account Settings */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-cyan-500 text-white rounded-full flex items-center justify-center font-bold">6</div>
          <h3 className="text-2xl font-bold text-neutral-800">{t('howItWorks:gettingStarted.managingAccount.title')}</h3>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <button
            onClick={() => navigate('/account?tab=profile')}
            className="bg-white rounded-2xl border border-neutral-200 p-6 hover:shadow-lg transition-all hover:scale-[1.02] text-left"
          >
            <SoftIcon name="user" className="w-12 h-12 mb-4" />
            <h4 className="font-semibold text-neutral-800 mb-2">{t('howItWorks:gettingStarted.managingAccount.profileSettings.title')}</h4>
            <p className="text-sm text-neutral-600 mb-3">{t('howItWorks:gettingStarted.managingAccount.profileSettings.desc')}</p>
            <p className="text-xs text-neutral-400">{t('howItWorks:gettingStarted.managingAccount.profileSettings.access')}</p>
          </button>

          <button
            onClick={() => navigate('/account?tab=subscription')}
            className="bg-white rounded-2xl border border-neutral-200 p-6 hover:shadow-lg transition-all hover:scale-[1.02] text-left"
          >
            <SoftIcon name="ticket" className="w-12 h-12 mb-4" />
            <h4 className="font-semibold text-neutral-800 mb-2">{t('howItWorks:gettingStarted.managingAccount.subscription.title')}</h4>
            <p className="text-sm text-neutral-600 mb-3">{t('howItWorks:gettingStarted.managingAccount.subscription.desc')}</p>
            <p className="text-xs text-neutral-400">{t('howItWorks:gettingStarted.managingAccount.subscription.access')}</p>
          </button>

          <button
            onClick={() => navigate('/account?tab=settings')}
            className="bg-white rounded-2xl border border-neutral-200 p-6 hover:shadow-lg transition-all hover:scale-[1.02] text-left"
          >
            <SoftIcon name="bell" className="w-12 h-12 mb-4" />
            <h4 className="font-semibold text-neutral-800 mb-2">{t('howItWorks:gettingStarted.managingAccount.notifications.title')}</h4>
            <p className="text-sm text-neutral-600 mb-3">{t('howItWorks:gettingStarted.managingAccount.notifications.desc')}</p>
            <p className="text-xs text-neutral-400">{t('howItWorks:gettingStarted.managingAccount.notifications.access')}</p>
          </button>
        </div>
      </div>

      {/* Quick Tips Section */}
      <div className="bg-blue-50 rounded-2xl p-8 border border-cyan-100">
        <h3 className="text-xl font-bold text-neutral-800 mb-6 text-center">{t('howItWorks:gettingStarted.proTips.title')}</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="flex gap-4">
            <SoftIcon name="check" className="w-10 h-10 flex-shrink-0" />
            <div>
              <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.proTips.completeProfile.title')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.proTips.completeProfile.desc')}</p>
            </div>
          </div>
          <div className="flex gap-4">
            <SoftIcon name="check" className="w-10 h-10 flex-shrink-0" />
            <div>
              <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.proTips.useSavedSearches.title')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.proTips.useSavedSearches.desc')}</p>
            </div>
          </div>
          <div className="flex gap-4">
            <SoftIcon name="check" className="w-10 h-10 flex-shrink-0" />
            <div>
              <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.proTips.exploreCities.title')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.proTips.exploreCities.desc')}</p>
            </div>
          </div>
          <div className="flex gap-4">
            <SoftIcon name="check" className="w-10 h-10 flex-shrink-0" />
            <div>
              <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.proTips.enableNotifications.title')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.proTips.enableNotifications.desc')}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default SettingsAndTips;
