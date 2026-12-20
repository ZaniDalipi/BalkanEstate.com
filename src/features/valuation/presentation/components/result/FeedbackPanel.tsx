import React from 'react';
import { useTranslation } from 'react-i18next';
import { useValuationFeedback } from '../../hooks/useValuationV2';
import type { FeedbackVerdict } from '../../../data/valuationV2Api';
import { GLASS_CARD, SEGMENT_OFF, SEGMENT_ON, SEGMENT_OPTION, SEGMENT_TRACK } from '../styles';

const OPTIONS: { v: FeedbackVerdict; label: string }[] = [
  { v: 'too_low', label: 'Too low' }, { v: 'about_right', label: 'About right' }, { v: 'too_high', label: 'Too high' }, { v: 'unsure', label: 'Not sure' },
];

/** Feedback only: it is never used as evidence of value. */
export const FeedbackPanel: React.FC<{ valuationId: string }> = ({ valuationId }) => {
  const { t } = useTranslation('valuation');
  const m = useValuationFeedback(valuationId);
  return (
    <section className={`${GLASS_CARD} p-5`} aria-labelledby="v2-feedback-title">
      <h3 id="v2-feedback-title" className="text-sm font-bold text-neutral-900">{t('v2.feedback.title', 'Was this estimate helpful?')}</h3>
      <div className={`mt-3 grid grid-cols-2 gap-1 sm:grid-cols-4 ${SEGMENT_TRACK}`}>
        {OPTIONS.map((o) => (
          <button key={o.v} type="button" disabled={m.isPending} aria-pressed={m.variables === o.v && m.isSuccess}
            onClick={() => m.mutate(o.v)} className={`${SEGMENT_OPTION} ${m.variables === o.v && m.isSuccess ? SEGMENT_ON : SEGMENT_OFF}`}>
            {t(`v2.feedback.${o.v}`, o.label)}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-neutral-500" role="status">
        {m.isSuccess ? t('v2.feedback.thanks', 'Thank you — this helps us improve.') : m.isError ? t('v2.feedback.error', 'Could not send your answer. Please try again.') : null}
      </p>
    </section>
  );
};
