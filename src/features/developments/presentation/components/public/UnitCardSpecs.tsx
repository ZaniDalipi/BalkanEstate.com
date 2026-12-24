import React from 'react';
import { useTranslation } from 'react-i18next';
import { Bath, BedDouble, Compass, Layers, Maximize } from 'lucide-react';
import { cn } from '@/src/shared/utils/cn';
import type { PublicUnit } from '../../../domain/types';
import { formatArea } from '../../../domain/format';
import { orientationKey, showsBedrooms } from '../../../domain/unitCard';

const Spec: React.FC<{ icon: React.ReactNode; label: string; children: React.ReactNode }> = ({ icon, label, children }) => (
  <div className="flex min-w-0 items-center gap-1.5 text-sm text-slate-700" title={label}>
    <span className="text-slate-400">{icon}</span>
    <span className="sr-only">{label}: </span>
    <span className="truncate font-medium">{children}</span>
  </div>
);

/** A unit's bedrooms, bathrooms, storeys (when more than one), area and orientation, translated and labelled for screen readers. */
export const UnitCardSpecs: React.FC<{ unit: PublicUnit; area?: number; className?: string }> = ({ unit, area, className }) => {
  const { t } = useTranslation('developments');
  // A studio says so even when its bedrooms were left empty.
  const beds = showsBedrooms(unit) ? unit.beds : unit.unitType === 'studio' ? 0 : undefined;
  return (
    <div className={cn('grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-slate-900/[0.035] px-4 py-3 ring-1 ring-inset ring-white/60', className)}>
      {typeof beds === 'number' && (
        <Spec icon={<BedDouble className="h-4 w-4" aria-hidden="true" />} label={t('explorer.card.rooms', 'Bedrooms')}>
          {beds === 0 ? t('explorer.studio', 'Studio') : beds}
        </Spec>
      )}
      {typeof unit.baths === 'number' && (
        <Spec icon={<Bath className="h-4 w-4" aria-hidden="true" />} label={t('explorer.card.baths', 'Bathrooms')}>
          {unit.baths}
        </Spec>
      )}
      {typeof unit.storeys === 'number' && unit.storeys > 1 && (
        <Spec icon={<Layers className="h-4 w-4" aria-hidden="true" />} label={t('explorer.card.storeys', 'Storeys')}>
          {unit.storeys}
        </Spec>
      )}
      {area ? (
        <Spec icon={<Maximize className="h-4 w-4" aria-hidden="true" />} label={t('explorer.card.area', 'Area')}>
          {formatArea(area)}
        </Spec>
      ) : null}
      {unit.orientation && (
        <Spec icon={<Compass className="h-4 w-4" aria-hidden="true" />} label={t('unit.orientation', 'Orientation')}>
          {t(`explorer.orientation.${orientationKey(unit.orientation)}`, unit.orientation)}
        </Spec>
      )}
    </div>
  );
};
