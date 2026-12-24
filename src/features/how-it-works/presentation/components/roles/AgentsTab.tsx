import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { useHowItWorksPrices } from '@/src/shared/query/hooks';
import { featureText } from '../../../domain/featureText';
import CheckIcon from '../CheckIcon';

/** For agents: the independent and agency paths and how to join an agency. */
const AgentsTab: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  const { prices } = useHowItWorksPrices();
  return (
    <div className="animate-fade-in">
      <div className="text-center mb-12">
        <SoftIcon name="users" className="inline-block w-16 h-16 mb-4" />
        <h2 className="text-3xl font-bold text-neutral-800 mb-3">{t('howItWorks:agents.title')}</h2>
        <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
          {t('howItWorks:agents.subtitle')}
        </p>
      </div>

      {/* Two Paths */}
      <div className="grid md:grid-cols-2 gap-8 mb-12">
        {/* Independent Agent */}
        <div className="bg-white rounded-2xl border-2 border-purple-200 p-8 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-6">
            <SoftIcon name="user" className="w-12 h-12 flex-shrink-0" />
            <div>
              <h3 className="font-bold text-neutral-800">{t('howItWorks:agents.independent.title')}</h3>
              <span className="text-sm text-purple-600">{t('howItWorks:agents.independent.planType')}</span>
            </div>
          </div>
          <div className="mb-6">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-neutral-800">€{prices.agentPro.monthlyPrice ?? t('howItWorks:agents.independent.price').replace('€', '')}</span>
              <span className="text-neutral-500">/{prices.agentPro.monthlyBillingPeriod || 'month'}</span>
            </div>
            <p className="text-sm text-purple-600 mt-1">
              {prices.agentPro.yearlyPrice
                ? `or €${prices.agentPro.yearlyPrice}/year (save 33%)`
                : t('howItWorks:agents.independent.yearlyNote')}
            </p>
          </div>
          <ul className="space-y-3 mb-6">
            {(prices.agentPro.monthlyFeatures || [
              t('howItWorks:agents.independent.features.listings'),
              t('howItWorks:agents.independent.features.promotions'),
              t('howItWorks:agents.independent.features.profile'),
              t('howItWorks:agents.independent.features.ai'),
              t('howItWorks:agents.independent.features.analytics'),
              t('howItWorks:agents.independent.features.support'),
            ]).map((feature: unknown, idx: number) => (
              <li key={idx} className="flex items-center gap-2 text-sm text-neutral-600">
                <CheckIcon className="w-5 h-5 text-purple-500" />
                {featureText(feature, prices.agentPro.productMonthly)}
              </li>
            ))}
          </ul>
        </div>

        {/* Agency Agent */}
        <div className="bg-primary rounded-2xl p-8 text-white relative overflow-hidden">
          <div className="absolute top-4 right-4 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full">
            {t('howItWorks:agents.agency.free')}
          </div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-white/95 rounded-full flex items-center justify-center">
              <SoftIcon name="building" className="w-9 h-9" />
            </div>
            <div>
              <h3 className="font-bold">{t('howItWorks:agents.agency.title')}</h3>
              <span className="text-sm text-purple-200">{t('howItWorks:agents.agency.planType')}</span>
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-6">
            <span className="text-4xl font-bold">€{prices.agencyAgent.price ?? 0}</span>
            <span className="text-purple-200">/year</span>
          </div>
          <ul className="space-y-3 mb-6">
            {(prices.agencyAgent.features || [
              t('howItWorks:agents.agency.features.listings'),
              t('howItWorks:agents.agency.features.promotions'),
              t('howItWorks:agents.agency.features.branding'),
              t('howItWorks:agents.agency.features.collaboration'),
              t('howItWorks:agents.agency.features.support'),
            ]).map((feature: unknown, idx: number) => (
              <li key={idx} className="flex items-center gap-2 text-sm text-purple-100">
                <CheckIcon className="w-5 h-5 text-purple-200" />
                {featureText(feature, prices.agencyAgent.product)}
              </li>
            ))}
          </ul>
          <p className="text-sm text-purple-200">
            {t('howItWorks:agents.agency.note')}
          </p>
        </div>
      </div>

      {/* How to Join an Agency */}
      <div className="bg-purple-50 rounded-2xl p-8">
        <h3 className="text-xl font-bold text-neutral-800 mb-6">{t('howItWorks:agents.howToJoin.title')}</h3>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: '1',
              title: t('howItWorks:agents.howToJoin.step1.title'),
              description: t('howItWorks:agents.howToJoin.step1.desc'),
            },
            {
              step: '2',
              title: t('howItWorks:agents.howToJoin.step2.title'),
              description: t('howItWorks:agents.howToJoin.step2.desc'),
            },
            {
              step: '3',
              title: t('howItWorks:agents.howToJoin.step3.title'),
              description: t('howItWorks:agents.howToJoin.step3.desc'),
            },
          ].map((item) => (
            <div key={item.step} className="flex gap-4">
              <div className="w-10 h-10 bg-purple-500 text-white rounded-full flex items-center justify-center flex-shrink-0 font-bold">
                {item.step}
              </div>
              <div>
                <h4 className="font-semibold text-neutral-800 mb-1">{item.title}</h4>
                <p className="text-sm text-neutral-600">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AgentsTab;
