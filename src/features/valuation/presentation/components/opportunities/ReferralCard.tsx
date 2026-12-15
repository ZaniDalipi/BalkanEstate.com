import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ReferralStatus, ReferralView } from '../../../data/referralApi';
import { ACTION_FIELDS, AGENT_ACTIONS } from '../../../domain/referralActions';
import { useTransitionReferral } from '../../hooks/useReferrals';
import { useFormat } from '../result/useFormat';
import { TYPE_LABELS } from '../wizard/TypeStep';
import { INTENT_LABELS } from '../wizard/IntentStep';
import { GLASS_CARD } from '../styles';
import { ActionForm } from './ActionForm';
import { ACTION_LABELS, STATUS_LABELS } from './statusLabels';
import { ContactBlock } from './ContactBlock';

const newKey = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** One seller opportunity: an anonymous preview until accepted, then contact and pipeline steps. */
export const ReferralCard: React.FC<{ referral: ReferralView }> = ({ referral: r }) => {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  const move = useTransitionReferral();
  const [pending, setPending] = useState<string | null>(null);
  const actions = r.nextActions.filter((a) => AGENT_ACTIONS.has(a));
  const p = r.preview;

  const run = (to: string, payload: Record<string, string> = {}) =>
    move.mutate({ id: r.id, to: to as ReferralStatus, key: newKey(), payload }, { onSuccess: () => setPending(null) });

  return (
    <li className={`${GLASS_CARD} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-neutral-900">
            {p.propertyType ? t(`v2.types.${p.propertyType}`, TYPE_LABELS[p.propertyType as keyof typeof TYPE_LABELS] ?? p.propertyType) : '—'}
            {p.approxAreaSqm ? ` · ~${p.approxAreaSqm} m²` : ''}
          </p>
          <p className="text-sm text-neutral-600">{[p.cityName, p.countryCode].filter(Boolean).join(', ')}</p>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{t(`v2.opportunities.status.${r.status}`, STATUS_LABELS[r.status] ?? r.status)}</span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        {p.valuationRange && <><dt className="text-neutral-500">{t('v2.opportunities.range', 'Estimate range')}</dt><dd className="tabular-nums">{f.eur(p.valuationRange.low)} – {f.eur(p.valuationRange.high)}</dd></>}
        {p.timeframe && <><dt className="text-neutral-500">{t('v2.opportunities.timeframe', 'Timeframe')}</dt><dd>{t(`v2.intents.${p.timeframe}`, INTENT_LABELS[p.timeframe as keyof typeof INTENT_LABELS] ?? p.timeframe)}</dd></>}
        {r.expiresAt && r.status === 'SENT_TO_AGENT' && <><dt className="text-neutral-500">{t('v2.opportunities.respondBy', 'Respond by')}</dt><dd>{f.date(r.expiresAt)}</dd></>}
      </dl>
      {r.contact ? <ContactBlock contact={r.contact} /> : r.status === 'SENT_TO_AGENT' && (
        <p className="mt-2 text-xs text-neutral-500">{t('v2.opportunities.hidden', 'Contact details are shown after you accept. Accepting confirms you will contact the seller.')}</p>
      )}
      {r.terms && <p className="mt-2 text-xs text-neutral-500">{t('v2.opportunities.terms', 'Terms: {{model}} (agreement {{version}})', { model: r.terms.model, version: r.terms.agreementVersion ?? '—' })}</p>}
      {actions.length > 0 && !pending && (
        <div className="mt-3 flex flex-wrap gap-2">
          {actions.map((a) => (
            <button key={a} type="button" disabled={move.isPending}
              onClick={() => (ACTION_FIELDS[a] ? setPending(a) : run(a))}
              className={`min-h-[44px] rounded-xl px-3 text-sm font-semibold ring-1 ${a === 'ACCEPTED' ? 'bg-primary text-white ring-primary' : 'bg-white/70 text-neutral-800 ring-slate-900/10 hover:bg-white'}`}>
              {t(`v2.opportunities.actions.${a}`, ACTION_LABELS[a] ?? a)}
            </button>
          ))}
        </div>
      )}
      {pending && <ActionForm action={pending} busy={move.isPending} onCancel={() => setPending(null)} onSubmit={(payload) => run(pending, payload)} />}
      {move.isError && <p role="alert" className="mt-2 text-sm text-red-700">{t('v2.opportunities.errors.transition', 'This step could not be recorded. Refresh and try again.')}</p>}
    </li>
  );
};
