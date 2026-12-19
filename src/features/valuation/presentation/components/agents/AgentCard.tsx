import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { optimizeImageUrl } from '@/config/mediaConfig';
import type { AgentRecommendation } from '../../../domain/valuationV2Types';
import { reasonText } from './reasonText';

interface Props {
  agent: AgentRecommendation;
  selectable: boolean;
  /** Consultations are on here, but this professional has not joined: say so instead of a silent card. */
  unavailable: boolean;
  selected: boolean;
  onToggle: () => void;
  onOpenProfile: () => void;
}

export const AgentCard: React.FC<Props> = ({ agent: a, selectable, unavailable, selected, onToggle, onOpenProfile }) => {
  const { t } = useTranslation('valuation');
  return (
    <li className={`flex flex-col rounded-2xl bg-gradient-to-b from-white to-slate-50/70 p-5 ring-1 transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(15,23,42,0.08)] motion-reduce:transform-none motion-reduce:transition-none ${selected ? 'ring-2 ring-primary shadow-[0_10px_30px_rgba(37,99,235,0.15)]' : 'ring-slate-900/[0.06]'}`}>
      <div className="flex items-start gap-3">
        {a.photoUrl
          ? <img src={optimizeImageUrl(a.photoUrl, { width: 96, height: 96 })} alt="" className="h-12 w-12 flex-shrink-0 rounded-full object-cover" loading="lazy" />
          : <SoftIcon name="user" className="h-12 w-12 flex-shrink-0" />}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-semibold text-neutral-900">
            <span className="truncate">{a.name}</span>
            {a.verified && (
              <span className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-3 w-3"><path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z" clipRule="evenodd" /></svg>
                {t('v2.agents.verified', 'Verified')}
              </span>
            )}
          </p>
          {a.agencyName && <p className="truncate text-sm text-neutral-600">{a.agencyName}</p>}
          {a.reviewCount > 0 && a.reviewAverage !== null && (
            <p className="text-xs text-neutral-500">{t('v2.agents.reviews', '{{rating}} from {{count}} verified reviews', { rating: a.reviewAverage.toFixed(1), count: a.reviewCount })}</p>
          )}
        </div>
      </div>
      {a.reasons.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {a.reasons.map((r) => <li key={r.code} className="rounded-full bg-primary/[0.07] px-2.5 py-1 text-xs font-medium text-primary">{reasonText(r, t)}</li>)}
        </ul>
      )}
      {unavailable && (
        <p className="mt-3 text-xs text-neutral-500">{t('v2.agents.notTaking', 'Not taking consultation requests through BalkanEstate yet. You can still contact them from their profile.')}</p>
      )}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <button type="button" onClick={onOpenProfile} className="min-h-[44px] rounded-xl px-3 text-sm font-semibold text-primary hover:bg-primary/5">
          {t('v2.agents.profile', 'View profile')}
        </button>
        {selectable && (
          <button type="button" aria-pressed={selected} onClick={onToggle}
            className={`min-h-[44px] rounded-xl px-3 text-sm font-semibold ring-1 ${selected ? 'bg-primary text-white ring-primary' : 'text-neutral-800 ring-slate-900/10 hover:bg-white'}`}>
            {selected ? t('v2.agents.selected', 'Selected') : t('v2.agents.select', 'Select for consultation')}
          </button>
        )}
      </div>
    </li>
  );
};
