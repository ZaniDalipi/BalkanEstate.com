import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { SoftIcon } from '@/src/shared/illustrations';
import { useHowItWorksVideos } from '../../hooks/useHowItWorksVideos';
import VideoPlaceholder from '../VideoPlaceholder';

/** Getting started, steps 1 and 2: creating an account and searching on the map. */
const AccountAndMapSteps: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  const videos = useHowItWorksVideos();
  return (
    <>
      {/* Step 1: Creating an Account */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-cyan-500 text-white rounded-full flex items-center justify-center font-bold">1</div>
          <h3 className="text-2xl font-bold text-neutral-800">{t('howItWorks:gettingStarted.createAccount.title')}</h3>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Video/Screenshot placeholder */}
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
            <VideoPlaceholder
              videoKey="getting-started-create-account"
              videos={videos}
              fallbackIcon={<SoftIcon name="user" className="block w-16 h-16 mx-auto mb-2" />}
              fallbackTitle={t('howItWorks:gettingStarted.createAccount.signUpModal')}
              fallbackSubtitle={t('howItWorks:gettingStarted.createAccount.clickSignUp')}
              className="aspect-video bg-blue-100"
            />
          </div>

          {/* Steps */}
          <div className="space-y-4">
            <div className="bg-neutral-50 rounded-xl p-5 border border-neutral-200">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-cyan-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-cyan-600 font-semibold text-sm">1</span>
                </div>
                <div>
                  <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.createAccount.step1.title')}</h4>
                  <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.createAccount.step1.desc')}</p>
                </div>
              </div>
            </div>
            <div className="bg-neutral-50 rounded-xl p-5 border border-neutral-200">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-cyan-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-cyan-600 font-semibold text-sm">2</span>
                </div>
                <div>
                  <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.createAccount.step2.title')}</h4>
                  <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.createAccount.step2.desc')}</p>
                </div>
              </div>
            </div>
            <div className="bg-neutral-50 rounded-xl p-5 border border-neutral-200">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-cyan-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-cyan-600 font-semibold text-sm">3</span>
                </div>
                <div>
                  <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.createAccount.step3.title')}</h4>
                  <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.createAccount.step3.desc')}</p>
                </div>
              </div>
            </div>
            <div className="bg-neutral-50 rounded-xl p-5 border border-neutral-200">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-cyan-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-cyan-600 font-semibold text-sm">4</span>
                </div>
                <div>
                  <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.createAccount.step4.title')}</h4>
                  <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.createAccount.step4.desc')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step 2: Using the Map Search */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-cyan-500 text-white rounded-full flex items-center justify-center font-bold">2</div>
          <h3 className="text-2xl font-bold text-neutral-800">{t('howItWorks:gettingStarted.interactiveMap.title')}</h3>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Steps */}
          <div className="space-y-4">
            <p className="text-neutral-600 mb-4">
              {t('howItWorks:gettingStarted.interactiveMap.intro')}
            </p>
            <div className="bg-blue-50 rounded-xl p-5 border border-blue-200">
              <div className="flex items-start gap-3">
                <SoftIcon name="mapGrid" className="w-7 h-7 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.interactiveMap.panZoom.title')}</h4>
                  <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.interactiveMap.panZoom.desc')}</p>
                </div>
              </div>
            </div>
            <div className="bg-purple-50 rounded-xl p-5 border border-purple-200">
              <div className="flex items-start gap-3">
                <SoftIcon name="search" className="w-7 h-7 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.interactiveMap.drawCustomAreas.title')}</h4>
                  <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.interactiveMap.drawCustomAreas.desc')}</p>
                </div>
              </div>
            </div>
            <div className="bg-green-50 rounded-xl p-5 border border-green-200">
              <div className="flex items-start gap-3">
                <SoftIcon name="home" className="w-7 h-7 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.interactiveMap.clickProperties.title')}</h4>
                  <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.interactiveMap.clickProperties.desc')}</p>
                </div>
              </div>
            </div>
            <div className="bg-orange-50 rounded-xl p-5 border border-orange-200">
              <div className="flex items-start gap-3">
                <div>
                  <h4 className="font-semibold text-neutral-800 mb-1">{t('howItWorks:gettingStarted.interactiveMap.filterResults.title')}</h4>
                  <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.interactiveMap.filterResults.desc')}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Video/Screenshot placeholder - clickable to search */}
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/search')}>
            <VideoPlaceholder
              videoKey="getting-started-map-search"
              videos={videos}
              fallbackIcon={<SoftIcon name="mapGrid" className="block w-16 h-16 mx-auto mb-2" />}
              fallbackTitle={t('howItWorks:gettingStarted.interactiveMap.mapView')}
              fallbackSubtitle={t('howItWorks:gettingStarted.interactiveMap.mapViewDesc')}
              className="aspect-video bg-blue-100"
            />
          </div>
        </div>
      </div>

    </>
  );
};

export default AccountAndMapSteps;
