import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import CheckIcon from '../CheckIcon';

/** Premium features: AI insights, the calculators and the analytics dashboard. */
const PremiumInsights: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* AI Insights */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <SoftIcon name="lightbulb" className="w-10 h-10 flex-shrink-0" />
          <div>
            <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2 py-1 rounded-full">{t('howItWorks:premiumFeatures.insights.badge')}</span>
            <h3 className="text-2xl font-bold text-neutral-800">{t('howItWorks:premiumFeatures.insights.title')}</h3>
          </div>
        </div>
        <p className="text-neutral-600 mb-6">{t('howItWorks:premiumFeatures.insights.desc')}</p>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {['priceAnalysis', 'neighborhood', 'investment', 'marketTrends'].map((key) => (
            <div key={key} className="bg-purple-50 border border-purple-100 rounded-xl p-5 hover:shadow-md transition-shadow">
              <h4 className="font-semibold text-neutral-800 mb-2">{t(`howItWorks:premiumFeatures.insights.types.${key}.title`)}</h4>
              <p className="text-sm text-neutral-600">{t(`howItWorks:premiumFeatures.insights.types.${key}.desc`)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Financial Calculators */}
      <div className="bg-primary rounded-2xl p-8 md:p-12 text-white mb-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative">
          <div className="flex items-center gap-3 mb-2">
            <SoftIcon name="calculator" className="w-8 h-8 flex-shrink-0" />
            <h3 className="text-2xl font-bold">{t('howItWorks:premiumFeatures.calculators.title')}</h3>
          </div>
          <p className="text-indigo-200 mb-8">{t('howItWorks:premiumFeatures.calculators.subtitle')}</p>
          <div className="grid md:grid-cols-3 gap-6">
            {['mortgage', 'rentVsBuy', 'investment'].map((calc) => (
              <div key={calc} className="bg-white/10 backdrop-blur rounded-2xl p-6">
                <span className="bg-white/20 text-white text-xs font-bold px-2 py-1 rounded-full">{t(`howItWorks:premiumFeatures.calculators.${calc}.badge`)}</span>
                <h4 className="font-semibold mt-3 mb-2">{t(`howItWorks:premiumFeatures.calculators.${calc}.title`)}</h4>
                <p className="text-sm text-indigo-200 mb-4">{t(`howItWorks:premiumFeatures.calculators.${calc}.desc`)}</p>
                <ul className="space-y-2">
                  {['monthly', 'comparison', calc === 'mortgage' ? 'total' : calc === 'rentVsBuy' ? 'breakeven' : 'roi', calc === 'mortgage' ? 'amortization' : calc === 'rentVsBuy' ? 'wealth' : 'cashflow'].map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-sm text-indigo-100">
                      <CheckIcon className="w-4 h-4 text-indigo-200" />
                      {t(`howItWorks:premiumFeatures.calculators.${calc}.features.${feature}`)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Analytics Dashboard */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <SoftIcon name="chart" className="w-10 h-10 flex-shrink-0" />
          <div>
            <span className="bg-cyan-100 text-cyan-700 text-xs font-bold px-2 py-1 rounded-full">{t('howItWorks:premiumFeatures.analytics.badge')}</span>
            <h3 className="text-2xl font-bold text-neutral-800">{t('howItWorks:premiumFeatures.analytics.title')}</h3>
          </div>
        </div>
        <p className="text-neutral-600 mb-6">{t('howItWorks:premiumFeatures.analytics.desc')}</p>
        <div className="grid md:grid-cols-2 gap-8">
          <div className="grid grid-cols-2 gap-4">
            {['views', 'inquiries', 'favorites', 'shares', 'demographics', 'sources'].map((metric) => (
              <div key={metric} className="bg-cyan-50 border border-cyan-100 rounded-xl p-4">
                <p className="text-sm font-medium text-neutral-800">{t(`howItWorks:premiumFeatures.analytics.metrics.${metric}`)}</p>
              </div>
            ))}
          </div>
          <div className="bg-neutral-50 rounded-2xl p-6 border border-neutral-200">
            <h4 className="font-semibold text-neutral-800 mb-4">{t('howItWorks:premiumFeatures.analytics.reports.title')}</h4>
            <ul className="space-y-3">
              {['weekly', 'comparison', 'recommendations'].map((report) => (
                <li key={report} className="flex items-center gap-3 text-sm text-neutral-600">
                  <CheckIcon className="w-4 h-4 text-cyan-500" />
                  {t(`howItWorks:premiumFeatures.analytics.reports.${report}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

    </>
  );
};

export default PremiumInsights;
