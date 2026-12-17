import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';

export const ValuationHero: React.FC<{ showTrust: boolean }> = ({ showTrust }) => {
  const { t } = useTranslation('valuation');
  const reduce = useReducedMotion();
  const trust = [
    t('page.trust1', 'Free & Instant'),
    t('page.trust2', 'No Login Required'),
    t('v2.marketing.trustEvidence', 'Evidence shown for every figure'),
  ];
  return (
    <div className="relative overflow-hidden print:hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent [mask-image:linear-gradient(to_bottom,black_70%,transparent)]" />
      <div className="absolute inset-0 opacity-30 [mask-image:linear-gradient(to_bottom,black_70%,transparent)]" aria-hidden>
        <div className="absolute left-10 top-20 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute bottom-10 right-10 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
      </div>
      <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.5 }}
        className="relative mx-auto max-w-4xl px-4 py-12 text-center sm:px-6 sm:py-20 landscape:py-8">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/80 px-4 py-2 shadow-sm backdrop-blur-sm">
          <SoftIcon name="chart" className="h-5 w-5" />
          <span className="text-sm font-semibold text-primary">{t('v2.marketing.badge', 'Free estimate')}</span>
        </div>
        <h1 className="mb-6 text-4xl font-extrabold leading-tight text-neutral-900 sm:text-5xl lg:text-6xl landscape:text-3xl">
          {t('page.title', "What's My Property Worth?")}
        </h1>
        <p className="mx-auto mb-8 max-w-2xl text-lg text-neutral-600 sm:text-xl">
          {t('v2.marketing.subtitle', 'An instant estimate from comparable properties near yours — with the evidence behind it, and an honest answer when the data is too thin.')}
        </p>
        {showTrust && (
          <ul className="flex flex-wrap items-center justify-center gap-6 text-sm text-neutral-500">
            {trust.map((text) => (
              <li key={text} className="flex items-center gap-2"><SoftIcon name="check" className="h-6 w-6" /><span>{text}</span></li>
            ))}
          </ul>
        )}
      </motion.div>
    </div>
  );
};
