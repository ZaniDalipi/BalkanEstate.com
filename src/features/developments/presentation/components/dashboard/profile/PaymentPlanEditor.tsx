import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/src/shared/utils/cn';
import type { Development } from '../../../../domain/types';
import { PROFILE_LIMITS, paymentTotal, validatePaymentPlan, type PaymentStepRow } from '../../../../domain/validation/residenceProfileValidation';
import { ProfileCard } from './ProfileCard';
import { AddRowButton, ListError, PROFILE_INPUT, ProfileField, ProfileRow } from './ProfileControls';
import { paymentPayload, paymentRows } from './profileRows';
import { useProfileSection } from './useProfileSection';

type Plan = { steps: PaymentStepRow[]; note: string };
const validate = (p: Plan) => validatePaymentPlan(p.steps, p.note);
const payload = (p: Plan) => paymentPayload(p.steps, p.note);

/** "Payment plan": instalments with their share, which must add up to 100%. */
export const PaymentPlanEditor: React.FC<{ development: Development; canEdit: boolean }> = ({ development, canEdit }) => {
  const { t } = useTranslation('developments');
  const s = useProfileSection({ development, read: paymentRows, validate, payload, field: 'paymentPlan' });
  const { steps, note } = s.value;
  const setStep = (i: number, patch: Partial<PaymentStepRow>) => s.change({ note, steps: steps.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const total = paymentTotal(steps);

  return (
    <ProfileCard
      id="profile-payment"
      title={t('profile.payment.title', 'Payment plan')}
      intro={t('profile.payment.intro', 'When buyers pay and how much, e.g. 30% on signing, 40% at the roof, 30% on handover. Leave it empty if you sell only with full payment.')}
      canEdit={canEdit}
      dirty={s.dirty}
      saved={s.saved}
      saving={s.saving}
      formError={s.formError}
      onSave={() => void s.save()}
      onDiscard={s.discard}
    >
      {steps.map((r, i) => (
        <ProfileRow key={i} onRemove={() => s.change({ note, steps: steps.filter((_, j) => j !== i) })} removeLabel={t('profile.remove', { n: i + 1, defaultValue: 'Remove line {{n}}' })}>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <ProfileField id={`pay-${i}-label`} label={t('profile.payment.label', 'When')} error={s.errors[`paymentPlan.steps.${i}.label`]}>
              <input className={PROFILE_INPUT} value={r.label} maxLength={PROFILE_LIMITS.paymentLabel} placeholder={t('profile.payment.placeholder', 'e.g. On signing the contract')} onChange={(e) => setStep(i, { label: e.target.value })} />
            </ProfileField>
            <ProfileField id={`pay-${i}-percent`} label={t('profile.payment.percent', 'Share (%)')} error={s.errors[`paymentPlan.steps.${i}.percent`]}>
              <input className={PROFILE_INPUT} inputMode="numeric" value={r.percent} onChange={(e) => setStep(i, { percent: e.target.value.replace(/[^\d]/g, '') })} />
            </ProfileField>
          </div>
        </ProfileRow>
      ))}
      {steps.length > 0 && (
        <p className={cn('text-sm font-medium', total === 100 ? 'text-emerald-700' : 'text-amber-700')} aria-live="polite">
          {t('profile.payment.total', { total, defaultValue: 'Total: {{total}}% of 100%' })}
        </p>
      )}
      <ListError error={s.errors['paymentPlan.steps']} />
      <AddRowButton full={steps.length >= PROFILE_LIMITS.paymentSteps} label={t('profile.payment.add', 'Add an instalment')} onClick={() => s.change({ note, steps: [...steps, { label: '', percent: '' }] })} />
      <ProfileField id="pay-note" label={t('profile.payment.note', 'Note for buyers (optional)')} error={s.errors['paymentPlan.note']}>
        <input className={PROFILE_INPUT} value={note} maxLength={PROFILE_LIMITS.paymentNote} placeholder={t('profile.payment.notePlaceholder', 'e.g. Bank loans accepted. 5% off for full payment.')} onChange={(e) => s.change({ steps, note: e.target.value })} />
      </ProfileField>
    </ProfileCard>
  );
};
