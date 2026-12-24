import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import CheckIcon from '../CheckIcon';

/** Premium features: the value proposition, AI search and the AI description. */
const PremiumAiTools: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* Main Value Prop */}
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-neutral-800 mb-3">{t('howItWorks:premiumFeatures.title')}</h2>
        <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
          {t('howItWorks:premiumFeatures.subtitle')}
        </p>
      </div>

      {/* AI Search Section */}
      <div className="bg-amber-500 rounded-2xl p-8 md:p-12 text-white mb-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <SoftIcon name="search" className="w-10 h-10 flex-shrink-0" />
                <div>
                  <span className="bg-white/20 text-white text-xs font-bold px-2 py-1 rounded-full">{t('howItWorks:premiumFeatures.aiSearch.badge')}</span>
                  <h3 className="text-2xl font-bold mt-1">{t('howItWorks:premiumFeatures.aiSearch.title')}</h3>
                </div>
              </div>
              <p className="text-amber-100 mb-4">{t('howItWorks:premiumFeatures.aiSearch.desc')}</p>
              <div className="bg-white/10 rounded-xl p-4 mb-4">
                <p className="text-sm text-amber-100 italic">{t('howItWorks:premiumFeatures.aiSearch.example')}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {['natural', 'smart', 'learn', 'instant'].map((key) => (
                  <div key={key} className="flex items-center gap-2">
                    <CheckIcon className="w-4 h-4 text-amber-200" />
                    <span className="text-sm">{t(`howItWorks:premiumFeatures.aiSearch.features.${key}`)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="w-full md:w-80 bg-white/20 rounded-2xl p-6">
              <div className="bg-white rounded-xl p-4 text-neutral-800">
                <div className="flex items-center gap-2 mb-3">
                  <span className="font-medium text-sm">{t('howItWorks:ui.howItWorksPage.aiSearch', 'AI Search')}</span>
                </div>
                <div className="bg-neutral-100 rounded-lg p-3 mb-3">
                  <p className="text-xs text-neutral-500">{t('howItWorks:ui.howItWorksPage.findMeA', 'Find me a...')}</p>
                </div>
                <div className="space-y-2">
                  <div className="h-2 bg-neutral-200 rounded-full w-3/4"></div>
                  <div className="h-2 bg-neutral-200 rounded-full w-1/2"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Auto Description */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <SoftIcon name="lightbulb" className="w-10 h-10 flex-shrink-0" />
          <div>
            <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-1 rounded-full">{t('howItWorks:premiumFeatures.aiDescription.badge')}</span>
            <h3 className="text-2xl font-bold text-neutral-800">{t('howItWorks:premiumFeatures.aiDescription.title')}</h3>
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <p className="text-neutral-600 mb-6">{t('howItWorks:premiumFeatures.aiDescription.desc')}</p>
            <div className="grid grid-cols-2 gap-4">
              {['professional', 'seo', 'multilingual', 'customizable'].map((key) => (
                <div key={key} className="flex items-center gap-2">
                  <CheckIcon className="w-4 h-4 text-amber-500" />
                  <span className="text-sm text-neutral-600">{t(`howItWorks:premiumFeatures.aiDescription.features.${key}`)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-neutral-50 rounded-2xl p-6 border border-neutral-200">
            <h4 className="font-semibold text-neutral-800 mb-4">{t('howItWorks:premiumFeatures.aiDescription.howItWorks')}</h4>
            <div className="space-y-3">
              {['step1', 'step2', 'step3', 'step4'].map((step, idx) => (
                <div key={step} className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 text-xs font-bold">{idx + 1}</div>
                  <span className="text-sm text-neutral-600">{t(`howItWorks:premiumFeatures.aiDescription.${step}`)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

    </>
  );
};

export default PremiumAiTools;
