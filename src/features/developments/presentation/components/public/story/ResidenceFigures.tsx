import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/src/lib/utils';
import type { ResidenceFigures as Figures } from '../../../../domain/residenceStory';
import { formatNumber, formatPrice } from '../../../../domain/format';
import { useCountUp } from './useCountUp';
import { Reveal } from './Reveal';
import { Shimmer } from '../../shared/Shimmer';

const VALUE = 'break-words font-display text-[2rem] font-medium leading-none tracking-tight sm:text-[2.5rem] lg:text-[2.15rem] xl:text-[2.4rem]';

const Figure: React.FC<{ label: string; children: React.ReactNode; accent?: boolean; delay: number }> = ({ label, children, accent, delay }) => (
  <Reveal as="li" delay={delay} className="flex min-w-0 flex-col justify-between gap-3 border-t border-slate-200 py-5 pr-4 sm:py-6">
    <span className={cn('flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]', accent ? 'text-emerald-700' : 'text-slate-500')}>
      {accent && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500 motion-reduce:animate-none" aria-hidden="true" />}
      {label}
    </span>
    {children}
  </Reveal>
);

const Count: React.FC<{ value: number; accent?: boolean }> = ({ value, accent }) => {
  const { ref, value: shown } = useCountUp<HTMLSpanElement>(value);
  return (
    <span ref={ref} className={cn(VALUE, 'tabular-nums', accent ? 'text-emerald-700' : 'text-slate-900')}>
      {formatNumber(shown)}
    </span>
  );
};

interface ResidenceFiguresProps {
  figures: Figures;
  currency?: string;
  /** The homes are still loading: the figures shimmer instead of showing 0. */
  loading?: boolean;
}

/** The residence in big numbers: homes, what is left, buildings, storeys, sizes and the starting price. */
export const ResidenceFigures: React.FC<ResidenceFiguresProps> = ({ figures, currency = 'EUR', loading }) => {
  const { t } = useTranslation('developments');
  if (loading) {
    return (
      <ul role="status" aria-busy="true" aria-label={t('story.loading.homes', 'Loading homes…')} className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex flex-col gap-4 border-t border-slate-200 py-5 pr-4 sm:py-6">
            <Shimmer className="h-3 w-20" />
            <Shimmer className="h-9 w-24 rounded-xl" />
          </li>
        ))}
      </ul>
    );
  }
  const { area } = figures;
  const items: React.ReactNode[] = [
    <Figure key="homes" label={t('story.figures.homes', 'Homes')} delay={0}>
      <Count value={figures.homes} />
    </Figure>,
    <Figure key="available" label={t('story.figures.available', 'Available now')} accent delay={0.06}>
      <Count value={figures.available} accent />
    </Figure>,
  ];
  if (figures.buildings > 0) {
    items.push(
      <Figure key="buildings" label={t('detail.buildings', 'Buildings')} delay={0.12}>
        <Count value={figures.buildings} />
      </Figure>
    );
  }
  if (figures.maxFloors) {
    items.push(
      <Figure key="floors" label={t('story.figures.floors', 'Storeys')} delay={0.18}>
        <Count value={figures.maxFloors} />
      </Figure>
    );
  }
  if (area) {
    items.push(
      <Figure key="area" label={t('story.figures.area', 'Sizes')} delay={0.24}>
        <span className={cn(VALUE, 'text-slate-900')}>
          {area.min === area.max ? formatNumber(Math.round(area.min)) : `${formatNumber(Math.round(area.min))}–${formatNumber(Math.round(area.max))}`}
          <span className="ml-1 font-sans text-base font-medium text-slate-500">m²</span>
        </span>
      </Figure>
    );
  }
  items.push(
    <Figure key="price" label={t('story.figures.priceFrom', 'Prices from')} delay={0.3}>
      <span className={cn(VALUE, 'text-slate-900')}>
        {figures.priceFrom != null ? formatPrice(figures.priceFrom, currency) : figures.homes > 0 ? t('unit.priceOnRequest', 'Price on request') : '—'}
      </span>
    </Figure>
  );

  return (
    <ul aria-label={t('story.figures.label', 'The residence in numbers')} className={cn('grid grid-cols-2 gap-x-6 sm:grid-cols-3', items.length > 4 && 'lg:grid-cols-6')}>
      {items}
    </ul>
  );
};
