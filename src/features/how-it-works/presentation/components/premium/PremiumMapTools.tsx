import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import CheckIcon from '../CheckIcon';

/** Premium features: the 3D map with sunlight, measurements and points of interest. */
const PremiumMapTools: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* 3D Map with Sunlight */}
      <div className="bg-yellow-500 rounded-2xl p-8 md:p-12 text-white mb-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative">
          <div className="flex items-center gap-3 mb-6">
            <SoftIcon name="sun" className="w-10 h-10 flex-shrink-0" />
            <div>
              <span className="bg-white/20 text-white text-xs font-bold px-2 py-1 rounded-full">{t('howItWorks:premiumFeatures.interactiveMap3D.badge')}</span>
              <h3 className="text-2xl font-bold mt-1">{t('howItWorks:premiumFeatures.interactiveMap3D.title')}</h3>
            </div>
          </div>
          <p className="text-yellow-100 mb-6 max-w-2xl">{t('howItWorks:premiumFeatures.interactiveMap3D.desc')}</p>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h4 className="font-semibold mb-4">{t('howItWorks:ui.howItWorksPage.features', 'Features')}</h4>
              <div className="grid grid-cols-2 gap-3">
                {['sunPosition', 'shadows', 'timeSlider', 'orientation'].map((key) => (
                  <div key={key} className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-2">
                    <CheckIcon className="w-4 h-4 text-yellow-200" />
                    <span className="text-sm">{t(`howItWorks:premiumFeatures.interactiveMap3D.features.${key}`)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white/20 rounded-2xl p-6">
              <h4 className="font-semibold mb-3">{t('howItWorks:premiumFeatures.interactiveMap3D.benefits.title')}</h4>
              <ul className="space-y-2 text-sm text-yellow-100">
                {['light', 'morning', 'balcony', 'energy'].map((key) => (
                  <li key={key} className="flex items-start gap-2">
                    <CheckIcon className="w-4 h-4 text-yellow-200 flex-shrink-0 mt-0.5" />
                    {t(`howItWorks:premiumFeatures.interactiveMap3D.benefits.${key}`)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Measurements & POI Grid */}
      <div className="grid md:grid-cols-2 gap-8 mb-12">
        {/* Measurements Tool */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-8 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-4">
            <SoftIcon name="ruler" className="w-12 h-12 flex-shrink-0" />
            <div>
              <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded-full">{t('howItWorks:premiumFeatures.measurements.badge')}</span>
              <h4 className="font-semibold text-neutral-800">{t('howItWorks:premiumFeatures.measurements.title')}</h4>
            </div>
          </div>
          <p className="text-neutral-600 mb-4">{t('howItWorks:premiumFeatures.measurements.desc')}</p>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {['distance', 'area', 'perimeter', 'save'].map((key) => (
              <div key={key} className="flex items-center gap-2 text-sm text-neutral-600">
                <CheckIcon className="w-4 h-4 text-blue-500" />
                {t(`howItWorks:premiumFeatures.measurements.features.${key}`)}
              </div>
            ))}
          </div>
          <div className="bg-blue-50 rounded-xl p-4">
            <h5 className="font-medium text-neutral-700 mb-2 text-sm">{t('howItWorks:premiumFeatures.measurements.useCases.title')}</h5>
            <ul className="text-xs text-neutral-600 space-y-1">
              {['plot', 'distance', 'garden', 'compare'].map((key) => (
                <li key={key}>• {t(`howItWorks:premiumFeatures.measurements.useCases.${key}`)}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* POI (Points of Interest) */}
        <div className="bg-white rounded-2xl border border-neutral-200 p-8 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-4">
            <SoftIcon name="pin" className="w-12 h-12 flex-shrink-0" />
            <div>
              <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-full">{t('howItWorks:premiumFeatures.poi.badge')}</span>
              <h4 className="font-semibold text-neutral-800">{t('howItWorks:premiumFeatures.poi.title')}</h4>
            </div>
          </div>
          <p className="text-neutral-600 mb-4">{t('howItWorks:premiumFeatures.poi.desc')}</p>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {['education', 'health', 'shopping', 'transport', 'dining', 'parks'].map((key) => (
              <div key={key} className="flex items-center gap-2 text-xs text-neutral-600 bg-neutral-50 rounded-lg px-2 py-1.5">
                <span className="text-green-500">●</span>
                {t(`howItWorks:premiumFeatures.poi.categories.${key}`)}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {['walkTime', 'driveTime', 'ratings', 'filter'].map((key) => (
              <span key={key} className="bg-green-50 text-green-700 text-xs px-2 py-1 rounded-full">
                {t(`howItWorks:premiumFeatures.poi.features.${key}`)}
              </span>
            ))}
          </div>
        </div>
      </div>

    </>
  );
};

export default PremiumMapTools;
