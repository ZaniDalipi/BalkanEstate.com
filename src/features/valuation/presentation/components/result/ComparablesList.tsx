import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ComparableV2 } from '../../../domain/valuationV2Types';
import { approxDistance } from '../../../domain/resultPresentation';
import { CATEGORY_LABELS } from './useEvidenceTiles';
import { useFormat } from './useFormat';

/** Comparable cards. Never an address: approximate distance only. */
export const ComparablesList: React.FC<{ items: ComparableV2[] }> = ({ items }) => {
  const { t } = useTranslation('valuation');
  const f = useFormat();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((c, i) => (
        <li key={c.id} className="rounded-2xl bg-white/70 p-4 ring-1 ring-slate-900/[0.06]">
          <div className="flex items-start justify-between gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
            <span className="text-right text-xs font-medium text-neutral-500">{t(`v2.categories.${c.category}`, CATEGORY_LABELS[c.category])}</span>
          </div>
          <p className="mt-2 text-lg font-bold tabular-nums text-neutral-900">{f.eur(c.priceEur)}</p>
          <p className="text-sm tabular-nums text-neutral-600">{c.areaSqm} m² · {f.eur(c.ppsqm)}/m²</p>
          <p className="mt-1 text-xs text-neutral-500">
            {[approxDistance(c.distanceM), c.bedrooms !== null ? t('v2.comparables.beds', '{{count}} bedrooms', { count: c.bedrooms }) : null,
              c.yearBuilt ? String(c.yearBuilt) : null, f.date(c.transactionDate ?? c.observedAt)].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-label={t('v2.comparables.weight', 'Influence on the estimate')}>
            <div className="h-full rounded-full bg-primary/70" style={{ width: `${Math.min(100, Math.round(c.weight * 100 * 4))}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
};
