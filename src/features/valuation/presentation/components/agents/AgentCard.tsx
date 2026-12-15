import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { optimizeImageUrl } from '@/config/mediaConfig';
import type { AgentRecommendation } from '../../../domain/valuationV2Types';
import { reasonText } from './reasonText';

interface Props {
  agent: AgentRecommendation;
  selectable: boolean;
  selected: boolean;
  onToggle: () => void;
  onOpenProfile: () => void;
}

export const AgentCard: React.FC<Props> = ({ agent: a, selectable, selected, onToggle, onOpenProfile }) => {
  const { t } = useTranslation('valuation');
  return (
    <li className={`rounded-2xl bg-white/75 p-4 ring-1 transition-shadow motion-reduce:transition-none ${selected ? 'ring-2 ring-primary' : 'ring-slate-900/[0.06]'}`}>
      <div className="flex items-start gap-3">
        {a.photoUrl
          ? <img src={optimizeImageUrl(a.photoUrl, { width: 96, height: 96 })} alt="" className="h-12 w-12 flex-shrink-0 rounded-full object-cover" loading="lazy" />
          : <SoftIcon name="user" className="h-12 w-12 flex-shrink-0" />}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-semibold text-neutral-900">
            <span className="truncate">{a.name}</span>
            {a.verified && <span className="text-xs font-semibold text-emerald-700">{t('v2.agents.verified', 'Verified')}</span>}
          </p>
          {a.agencyName && <p className="truncate text-sm text-neutral-600">{a.agencyName}</p>}
          {a.reviewCount > 0 && a.reviewAverage !== null && (
            <p className="text-xs text-neutral-500">{t('v2.agents.reviews', '{{rating}} from {{count}} verified reviews', { rating: a.reviewAverage.toFixed(1), count: a.reviewCount })}</p>
          )}
        </div>
      </div>
      {a.reasons.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-neutral-700">
          {a.reasons.map((r) => <li key={r.code} className="flex gap-1.5"><span aria-hidden className="text-primary">•</span>{reasonText(r, t)}</li>)}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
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
