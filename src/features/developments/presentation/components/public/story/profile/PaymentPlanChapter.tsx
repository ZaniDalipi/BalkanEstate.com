import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PaymentPlan } from '../../../../../domain/types';
import { formatPrice } from '../../../../../domain/format';
import { ACCENT } from '../AccentTitle';
import { Reveal } from '../Reveal';
import { SectionIntro } from '../SectionIntro';

/** Columns so no step sits alone: 2 → 2, 3 → 3, 4+ → 4. */
const COLS: Record<number, string> = { 1: 'sm:grid-cols-2', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3' };

/** Shades of the brand blue for the plan's segments, darkest first. */
const SHADES = ['#0252CD', '#2F6FDB', '#5B8DE6', '#88ABEE', '#B3C9F5', '#D6E2FA'];

interface PaymentPlanChapterProps {
  plan?: PaymentPlan;
  index: string;
  /** The cheapest home's price, to show what each instalment means in euros. */
  priceFrom?: number | null;
  currency?: string;
}

/**
 * "Payment plan": the instalments as one bar split by share, then each step
 * with its percentage set large and, when a starting price is known, what it
 * comes to for the cheapest home.
 */
export const PaymentPlanChapter: React.FC<PaymentPlanChapterProps> = ({ plan, index, priceFrom, currency = 'EUR' }) => {
  const { t } = useTranslation('developments');
  if (!plan?.steps.length) return null;
  const steps = plan.steps;

  return (
    <section id="payment" aria-labelledby="payment-heading" className="scroll-mt-24 py-16 sm:py-24">
      <SectionIntro
        index={index}
        eyebrow={t('story.payment.eyebrow', 'Payment plan')}
        title={t('story.payment.title', { accent: ACCENT, defaultValue: 'Pay {{accent}}' })}
        accent={t('story.payment.accent', 'as it is built')}
        titleId="payment-heading"
        lead={plan.note}
      />
      <Reveal className="mt-12">
        <div className="flex h-4 overflow-hidden rounded-full" aria-hidden="true">
          {steps.map((s, i) => (
            <span key={i} style={{ width: `${s.percent}%`, background: SHADES[i % SHADES.length] }} className="h-full border-r-2 border-white last:border-r-0" />
          ))}
        </div>
      </Reveal>
      <ol className={`mt-8 grid gap-5 ${COLS[steps.length] ?? 'sm:grid-cols-2 lg:grid-cols-4'}`}>
        {steps.map((s, i) => (
          <Reveal as="li" key={i} delay={Math.min(i, 6) * 0.06} className="rounded-3xl border border-slate-200 bg-white p-6">
            <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: SHADES[i % SHADES.length] }} aria-hidden="true" />
              {t('story.payment.step', { n: i + 1, defaultValue: 'Step {{n}}' })}
            </span>
            <p className="mt-3 font-display text-5xl font-medium leading-none text-slate-900">{s.percent}%</p>
            <h3 className="mt-3 text-[15px] font-medium text-slate-800">{s.label}</h3>
            {priceFrom ? (
              <p className="mt-1 text-xs text-slate-500">
                {t('story.payment.example', { amount: formatPrice(Math.round((priceFrom * s.percent) / 100), currency), defaultValue: 'From {{amount}}' })}
              </p>
            ) : null}
          </Reveal>
        ))}
      </ol>
    </section>
  );
};
