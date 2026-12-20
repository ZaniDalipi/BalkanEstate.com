import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useJoinProgramme, useOptOut, useParticipation } from '../../hooks/useReferrals';
import { GLASS_BUTTON, GLASS_CARD, PRIMARY_BUTTON, SHIMMER } from '../styles';

const STATUS: Record<string, string> = { pending: 'Under review', approved: 'Active', suspended: 'Suspended', opted_out: 'Not participating' };

/** Voluntary: joining is never automatic and never part of a subscription. */
export const ParticipationCard: React.FC = () => {
  const { t } = useTranslation('valuation');
  const q = useParticipation();
  const join = useJoinProgramme();
  const optOut = useOptOut();
  const [agree, setAgree] = useState(false);
  if (q.isLoading) return <div className={`h-32 ${SHIMMER}`} />;
  if (!q.data?.eligible) return null;
  const p = q.data.participation;
  const active = p && p.status !== 'opted_out';
  return (
    <section className={`${GLASS_CARD} space-y-3 p-5`} aria-labelledby="v2-programme-title">
      <h3 id="v2-programme-title" className="text-base font-bold text-neutral-900">{t('v2.opportunities.programme', 'Seller consultation programme')}</h3>
      <p className="text-sm text-neutral-700">{t('v2.opportunities.programmeText', 'Homeowners who request a consultation after a valuation can choose you. Participation is voluntary, separate from your subscription, and you can leave at any time.')}</p>
      {active ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{t(`v2.opportunities.participation.${p.status}`, STATUS[p.status])}</span>
          <button type="button" className={GLASS_BUTTON} disabled={optOut.isPending} onClick={() => optOut.mutate()}>{t('v2.opportunities.leave', 'Leave the programme')}</button>
        </div>
      ) : (
        <div className="space-y-2">
          <label className="flex min-h-[44px] items-start gap-3">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-5 w-5 rounded border-slate-300 text-primary" />
            <span className="text-sm text-neutral-700">
              {t('v2.opportunities.agree', 'I have read and accept the referral partner agreement (version {{version}}), including the 180-day attribution terms.', { version: q.data.currentAgreementVersion })}
            </span>
          </label>
          <button type="button" className={PRIMARY_BUTTON} disabled={!agree || join.isPending}
            onClick={() => join.mutate({ version: q.data.currentAgreementVersion, capacity: 10 })}>
            {t('v2.opportunities.join', 'Join the programme')}
          </button>
          {join.isError && <p role="alert" className="text-sm text-red-700">{t('v2.opportunities.errors.join', 'You could not join. Your licence must be verified first.')}</p>}
        </div>
      )}
    </section>
  );
};
