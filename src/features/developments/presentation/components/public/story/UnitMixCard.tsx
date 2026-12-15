import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import { optimizeImageUrl } from '@/config/mediaConfig';
import type { UnitMixRow } from '../../../../domain/residenceStory';
import { formatArea, formatNumber, formatPrice } from '../../../../domain/format';

interface UnitMixCardProps {
  row: UnitMixRow;
  currency?: string;
  onPick: (beds: number) => void;
  /** Reserve the plan's space even without one, so cards in a row line up. */
  withPlan?: boolean;
}

/** One apartment type: its bedrooms set large, sizes, starting price and how many are left; opens those homes. */
export const UnitMixCard: React.FC<UnitMixCardProps> = ({ row, currency = 'EUR', onPick, withPlan }) => {
  const { t } = useTranslation('developments');
  const studio = row.beds === 0;
  const name = studio ? t('story.mix.studio', 'Studio') : `${row.beds} ${t('filters.bedrooms', 'Bedrooms')}`;
  const share = row.total ? Math.round((row.available / row.total) * 100) : 0;
  const area = row.area && (row.area.min === row.area.max ? formatArea(row.area.min) : `${formatNumber(Math.round(row.area.min))}–${formatArea(Math.round(row.area.max))}`);

  return (
    <button
      type="button"
      onClick={() => onPick(row.beds)}
      aria-label={`${name} · ${t('story.mix.view', 'View these homes')}`}
      className="thumb-glass thumb-glass--panel thumb-glass--flat relative group flex h-full w-full flex-col rounded-[28px] p-6 text-left transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      {withPlan && (
        <span className="-mx-2 -mt-2 mb-5 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[20px] bg-white/80 ring-1 ring-inset ring-slate-900/5">
          {row.plan ? (
            <img
              src={optimizeImageUrl(row.plan, { width: 480 })}
              alt={t('story.mix.plan', 'Typical floor plan')}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
            />
          ) : (
            <LayoutGrid className="h-8 w-8 text-slate-300" aria-hidden="true" />
          )}
        </span>
      )}
      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{studio ? t('unit.type', 'Type') : t('filters.bedrooms', 'Bedrooms')}</span>
      <span className="mt-2 font-display text-5xl font-medium leading-none text-slate-900">{studio ? t('story.mix.studio', 'Studio') : row.beds}</span>
      <dl className="mt-6 space-y-2.5 border-t border-slate-100 pt-5 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-slate-500">{t('story.mix.size', 'Size')}</dt>
          <dd className="text-right font-semibold text-slate-900">{area || '—'}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-slate-500">{t('units.from', 'From')}</dt>
          <dd className="text-right font-semibold text-slate-900">{row.priceFrom != null ? formatPrice(row.priceFrom, currency) : t('unit.priceOnRequest', 'Price on request')}</dd>
        </div>
      </dl>
      <span className="mt-5 block h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        <span className="block h-full rounded-full bg-emerald-500 transition-[width] duration-700" style={{ width: `${share}%` }} />
      </span>
      <span className="mt-2 text-xs font-medium text-slate-600">
        {t('story.mix.availableOf', { available: row.available, total: row.total, defaultValue: '{{available}} of {{total}} available' })}
      </span>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-primary">
        {t('story.mix.view', 'View these homes')}
        <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
      </span>
    </button>
  );
};
