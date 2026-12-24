import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { SoftIcon } from '@/src/shared/illustrations';
import { useHowItWorksVideos } from '../../hooks/useHowItWorksVideos';
import VideoPlaceholder from '../VideoPlaceholder';

/** Getting started, steps 3 and 4: saving homes and searches, contacting sellers and agents. */
const SaveAndContactSteps: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  const videos = useHowItWorksVideos();
  return (
    <>
      {/* Step 3: Saving Properties */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-cyan-500 text-white rounded-full flex items-center justify-center font-bold">3</div>
          <h3 className="text-2xl font-bold text-neutral-800">{t('howItWorks:gettingStarted.savingProperties.title')}</h3>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <button
            onClick={() => navigate('/account?tab=favorites')}
            className="bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-all hover:scale-[1.02] text-left"
          >
            <div className="aspect-square bg-red-100 flex items-center justify-center">
              <div className="text-center p-4">
                <p className="text-red-500 font-semibold">{t('howItWorks:gettingStarted.savingProperties.saveToFavorites.title')}</p>
              </div>
            </div>
            <div className="p-5">
              <h4 className="font-semibold text-neutral-800 mb-2">{t('howItWorks:gettingStarted.savingProperties.saveToFavorites.heading')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.savingProperties.saveToFavorites.desc')}</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/account?tab=saved-searches')}
            className="bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-all hover:scale-[1.02] text-left"
          >
            <div className="aspect-square bg-blue-100 flex items-center justify-center">
              <div className="text-center p-4">
                <SoftIcon name="search" className="block w-12 h-12 mx-auto mb-2" />
                <p className="text-purple-500 font-semibold">{t('howItWorks:gettingStarted.savingProperties.saveSearch.title')}</p>
              </div>
            </div>
            <div className="p-5">
              <h4 className="font-semibold text-neutral-800 mb-2">{t('howItWorks:gettingStarted.savingProperties.saveSearch.heading')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.savingProperties.saveSearch.desc')}</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/account?tab=settings')}
            className="bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-all hover:scale-[1.02] text-left"
          >
            <div className="aspect-square bg-amber-100 flex items-center justify-center">
              <div className="text-center p-4">
                <SoftIcon name="bell" className="block w-12 h-12 mx-auto mb-2" />
                <p className="text-amber-500 font-semibold">{t('howItWorks:gettingStarted.savingProperties.getNotified.title')}</p>
              </div>
            </div>
            <div className="p-5">
              <h4 className="font-semibold text-neutral-800 mb-2">{t('howItWorks:gettingStarted.savingProperties.getNotified.heading')}</h4>
              <p className="text-sm text-neutral-600">{t('howItWorks:gettingStarted.savingProperties.getNotified.desc')}</p>
            </div>
          </button>
        </div>
      </div>

      {/* Step 4: Contacting Sellers/Agents */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-cyan-500 text-white rounded-full flex items-center justify-center font-bold">4</div>
          <h3 className="text-2xl font-bold text-neutral-800">{t('howItWorks:gettingStarted.contactingSellers.title')}</h3>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/agents')}>
            <VideoPlaceholder
              videoKey="getting-started-contact-agents"
              videos={videos}
              fallbackIcon={<SoftIcon name="chat" className="block w-16 h-16 mx-auto mb-2" />}
              fallbackTitle={t('howItWorks:gettingStarted.contactingSellers.contactForm')}
              fallbackSubtitle={t('howItWorks:gettingStarted.contactingSellers.onEveryPage')}
              className="aspect-video bg-green-100"
            />
          </div>

          <div className="space-y-4">
            <h4 className="text-lg font-semibold text-neutral-800">{t('howItWorks:gettingStarted.contactingSellers.multipleWays')}</h4>
            <div className="bg-green-50 rounded-xl p-4 border border-green-200">
              <div className="flex items-center gap-3">
                <SoftIcon name="chat" className="w-6 h-6" />
                <div>
                  <span className="font-medium text-neutral-800">{t('howItWorks:gettingStarted.contactingSellers.directMessage.title')}</span>
                  <p className="text-xs text-neutral-600">{t('howItWorks:gettingStarted.contactingSellers.directMessage.desc')}</p>
                </div>
              </div>
            </div>
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <div className="flex items-center gap-3">
                <SoftIcon name="phone" className="w-6 h-6 flex-shrink-0" />
                <div>
                  <span className="font-medium text-neutral-800">{t('howItWorks:gettingStarted.contactingSellers.phoneCall.title')}</span>
                  <p className="text-xs text-neutral-600">{t('howItWorks:gettingStarted.contactingSellers.phoneCall.desc')}</p>
                </div>
              </div>
            </div>
            <div className="bg-purple-50 rounded-xl p-4 border border-purple-200">
              <div className="flex items-center gap-3">
                <SoftIcon name="envelope" className="w-6 h-6 flex-shrink-0" />
                <div>
                  <span className="font-medium text-neutral-800">{t('howItWorks:gettingStarted.contactingSellers.email.title')}</span>
                  <p className="text-xs text-neutral-600">{t('howItWorks:gettingStarted.contactingSellers.email.desc')}</p>
                </div>
              </div>
            </div>
            <div className="bg-green-50 rounded-xl p-4 border border-green-200">
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                <div>
                  <span className="font-medium text-neutral-800">{t('howItWorks:gettingStarted.contactingSellers.whatsapp.title')}</span>
                  <p className="text-xs text-neutral-600">{t('howItWorks:gettingStarted.contactingSellers.whatsapp.desc')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </>
  );
};

export default SaveAndContactSteps;
