import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { useHowItWorksPrices } from '@/src/shared/query/hooks';
import { featureText } from '../../../domain/featureText';
import CheckIcon from '../CheckIcon';

/** For agencies: the plan, the steps and agent invitations. */
const AgenciesTab: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  const { prices } = useHowItWorksPrices();
  return (
    <div className="animate-fade-in">
      {/* Main Value Prop */}
      <div className="text-center mb-12">
        <SoftIcon name="building" className="inline-block w-16 h-16 mb-4" />
        <h2 className="text-3xl font-bold text-neutral-800 mb-3">{t('howItWorks:agencies.title')}</h2>
        <p className="text-lg text-neutral-600 max-w-2xl mx-auto">
          {t('howItWorks:agencies.subtitle')}
        </p>
      </div>

      {/* Pricing Card */}
      <div className="bg-orange-500 rounded-2xl p-8 md:p-12 text-white mb-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="relative">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div>
              <span className="text-orange-200 font-medium">{prices.enterprise.name || t('howItWorks:agencies.pricing.planName')}</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-5xl font-bold">€{prices.enterprise.price ?? t('howItWorks:agencies.pricing.price').replace('€', '')}</span>
                <span className="text-xl text-orange-200">/{prices.enterprise.billingPeriod || 'year'}</span>
              </div>
              <p className="text-orange-100 mt-2">{t('howItWorks:agencies.pricing.tagline')}</p>
            </div>
            <div className="bg-white/20 backdrop-blur rounded-2xl p-6 w-full md:w-auto">
              <h4 className="font-semibold mb-4 text-center">{t('howItWorks:agencies.pricing.whatsIncluded')}</h4>
              <ul className="space-y-3">
                {(prices.enterprise.features || [
                  t('howItWorks:agencies.pricing.features.listings'),
                  t('howItWorks:agencies.pricing.features.teamMembers'),
                  t('howItWorks:agencies.pricing.features.promotions'),
                  t('howItWorks:agencies.pricing.features.branding'),
                  t('howItWorks:agencies.pricing.features.ai'),
                  t('howItWorks:agencies.pricing.features.accountManager'),
                  t('howItWorks:agencies.pricing.features.analytics'),
                ]).map((feature: unknown, idx: number) => (
                  <li key={idx} className="flex items-center gap-2">
                    <CheckIcon className="w-5 h-5 text-orange-200 flex-shrink-0" />
                    <span className="text-sm">{featureText(feature, prices.enterprise.product)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* How It Works Steps */}
      <h3 className="text-2xl font-bold text-neutral-800 mb-8 text-center">{t('howItWorks:agencies.howToGetStarted')}</h3>
      <div className="grid md:grid-cols-4 gap-6 mb-12">
        {[
          {
            step: '1',
            title: t('howItWorks:agencies.steps.subscribe.title'),
            description: t('howItWorks:agencies.steps.subscribe.desc'),
            icon: 'ticket' as SoftIconName,
          },
          {
            step: '2',
            title: t('howItWorks:agencies.steps.createAgency.title'),
            description: t('howItWorks:agencies.steps.createAgency.desc'),
            icon: 'building' as SoftIconName,
          },
          {
            step: '3',
            title: t('howItWorks:agencies.steps.generateCoupons.title'),
            description: t('howItWorks:agencies.steps.generateCoupons.desc'),
            icon: 'users' as SoftIconName,
          },
          {
            step: '4',
            title: t('howItWorks:agencies.steps.growTogether.title'),
            description: t('howItWorks:agencies.steps.growTogether.desc'),
            icon: 'chart' as SoftIconName,
          },
        ].map((item) => {
          return (
            <div key={item.step} className="relative">
              <div className="bg-white rounded-2xl border border-neutral-200 p-6 h-full hover:shadow-lg transition-shadow">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                    <span className="text-orange-600 font-bold">{item.step}</span>
                  </div>
                  <SoftIcon name={item.icon} className="w-7 h-7" />
                </div>
                <h4 className="font-semibold text-neutral-800 mb-2">{item.title}</h4>
                <p className="text-sm text-neutral-600">{item.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Agent Invitation System */}
      <div className="bg-neutral-50 rounded-2xl p-8 mb-8">
        <h3 className="text-xl font-bold text-neutral-800 mb-6">{t('howItWorks:agencies.agentInvitation.title')}</h3>
        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h4 className="font-semibold text-neutral-700 mb-3">{t('howItWorks:agencies.agentInvitation.invitationCodes.title')}</h4>
            <p className="text-neutral-600 mb-4">
              {t('howItWorks:agencies.agentInvitation.invitationCodes.desc')}
            </p>
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <code className="text-sm text-orange-600">AGENCY-ABC123</code>
              <p className="text-xs text-neutral-500 mt-1">{t('howItWorks:agencies.agentInvitation.invitationCodes.example')}</p>
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-neutral-700 mb-3">{t('howItWorks:agencies.agentInvitation.subscriptionCoupons.title')}</h4>
            <p className="text-neutral-600 mb-4">
              {t('howItWorks:agencies.agentInvitation.subscriptionCoupons.desc')}
            </p>
            <div className="flex gap-2">
              {['AGENT-XYZ1', 'AGENT-XYZ2', 'AGENT-XYZ3'].map((code, idx) => (
                <span key={idx} className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-mono">
                  {code}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgenciesTab;
