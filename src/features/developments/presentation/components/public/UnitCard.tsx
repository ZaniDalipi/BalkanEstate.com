import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { cn } from '@/src/lib/utils';
import type { PublicUnit } from '../../../domain/types';
import { AvailabilityBadge } from '../shared/Badges';
import { CompanionNote } from './explorer/CompanionNote';
import { UnitCardSpecs } from './UnitCardSpecs';
import { formatPrice } from '../../../domain/format';
import { unitArea } from '../../../domain/unitFilters';
import { isPursuable } from '../../../domain/availability';
import { unitHighlights } from '../../../domain/unitCard';

interface UnitCardProps {
  unit: PublicUnit;
  slug: string;
  /** Open the unit in place (details drawer); defaults to the unit page. */
  onOpen?: (unitId: string) => void;
  /** Units sold together with it (its parking spot / storage room, or its apartment). */
  companions?: { comesWith: PublicUnit[]; soldWith: PublicUnit[] };
}

/**
 * Buyer-facing unit card: type and floor, the number set large, its photo
 * (its own, else its linked listing's cover) or else its plan, the key specs, up to three highlights, and the price. Units
 * that can no longer be pursued are dimmed so the grid reads at a glance.
 */
export const UnitCard: React.FC<UnitCardProps> = ({ unit, slug, onOpen, companions }) => {
  const { t } = useTranslation('developments');
  const area = unitArea(unit);
  const price = !unit.priceOnRequest && unit.price ? unit.price : undefined;
  const open = () => (onOpen ? onOpen(unit.id) : navigate(paths.developmentUnit(slug, unit.id)));
  const type = t(`explorer.unitType.${unit.unitType}`, unit.unitType);
  const highlights = unitHighlights(unit);
  const photo = unit.coverUrl;
  const plan = unit.floorplan?.url;
  const picture = photo ?? plan;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      }}
      aria-label={`${type} ${unit.unitNumber} · ${t('unit.viewDetails', 'View details')}`}
      className={cn(
        'thumb-glass thumb-glass--panel thumb-glass--flat relative group flex cursor-pointer flex-col rounded-[28px] p-5 transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        !isPursuable(unit.availability) && 'opacity-60 grayscale-[40%]'
      )}
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            {[type, unit.floorLabel].filter(Boolean).join(' · ')}
          </p>
          <h3 className="mt-1 font-display text-[1.75rem] font-medium leading-tight text-slate-900">{unit.unitNumber}</h3>
          {unit.buildingName && <p className="truncate text-xs text-slate-500">{unit.buildingName}</p>}
        </div>
        {picture ? (
          <img
            src={optimizeImageUrl(picture, { width: 160, height: 160 })}
            alt={photo ? '' : t('explorer.drawer.floorplan', 'Floor plan')}
            loading="lazy"
            decoding="async"
            className={cn(
              'h-[72px] w-[72px] shrink-0 rounded-xl border border-slate-100 bg-slate-50',
              photo ? 'object-cover' : 'object-contain p-1'
            )}
          />
        ) : (
          <AvailabilityBadge state={unit.availability} className="shrink-0" />
        )}
      </div>
      {picture && <AvailabilityBadge state={unit.availability} className="mt-3 self-start" />}

      <UnitCardSpecs unit={unit} area={area} className="mt-4" />

      {highlights.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {highlights.map((h) => (
            <li key={h.key} className="rounded-full bg-primary/[0.07] px-2.5 py-0.5 text-[11px] font-semibold text-primary">
              {t(h.key, h.defaultValue)}
            </li>
          ))}
        </ul>
      )}

      {companions && <div className="mt-3"><CompanionNote {...companions} /></div>}

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="min-w-0">
          {price ? (
            <p className="font-display text-2xl font-medium text-slate-900">{formatPrice(price, unit.currency)}</p>
          ) : (
            <p className="text-sm font-medium text-slate-600">
              {unit.priceNegotiable ? t('unit.byNegotiation', 'By negotiation') : t('unit.priceOnRequest', 'Price on request')}
            </p>
          )}
          {price && area ? (
            <p className="text-xs text-slate-500">{formatPrice(unit.pricePerSqm ?? Math.round(price / area), unit.currency)}/m²</p>
          ) : null}
        </div>
        <span
          className="thumb-glass-tint flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          aria-hidden="true"
        >
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </span>
      </div>
    </div>
  );
};
