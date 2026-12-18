import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

/** "Why" and "how it works", without unverifiable numbers. */
export const ValuationInfoSections: React.FC = () => {
  const { t } = useTranslation('valuation');
  const features: { icon: SoftIconName; title: string; text: string }[] = [
    { icon: 'bolt', title: t('features.instant.title', 'Instant Results'), text: t('features.instant.description', 'Get your property valuation in seconds, not days') },
    { icon: 'scales', title: t('v2.marketing.methodTitle', 'Transparent method'), text: t('v2.marketing.methodText', 'Every estimate shows the comparable properties, how reliable they are and what limits the result.') },
    { icon: 'chart', title: t('features.market.title', 'Market Insights'), text: t('features.market.description', 'Understand local trends and demand in your area') },
  ];
  const steps = [
    { title: t('howItWorks.step1.title', 'Enter Details'), text: t('howItWorks.step1.description', 'Provide your property location and basic features') },
    { title: t('v2.marketing.step2Title', 'Comparable analysis'), text: t('v2.marketing.step2Text', 'We compare it with similar properties nearby, weighting the closest and most reliable evidence most.') },
    { title: t('howItWorks.step3.title', 'Get Results'), text: t('howItWorks.step3.description', 'Receive your valuation with detailed breakdown and insights') },
  ];
  return (
    <div className="print:hidden">
      <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="text-center">
            <SoftIcon name={f.icon} className="mb-5 inline-block h-16 w-16" />
            <h3 className="mb-2 text-lg font-bold text-neutral-800">{f.title}</h3>
            <p className="text-sm leading-relaxed text-neutral-600">{f.text}</p>
          </div>
        ))}
      </div>
      <section className="mt-16 rounded-3xl border border-neutral-200/50 bg-gradient-to-br from-neutral-50 to-neutral-100/50 p-8 sm:p-10">
        <h2 className="mb-8 text-center text-2xl font-bold text-neutral-800">{t('howItWorks.title', 'How It Works')}</h2>
        <ol className="grid grid-cols-1 gap-8 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex flex-col items-center text-center">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-blue-600 text-lg font-bold text-white shadow-lg">{i + 1}</span>
              <h4 className="mb-2 font-semibold text-neutral-800">{s.title}</h4>
              <p className="text-sm text-neutral-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};
