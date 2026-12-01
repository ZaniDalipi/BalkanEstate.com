import React from 'react';
import { useTranslation } from 'react-i18next';
import { Maximize2 } from 'lucide-react';
import { optimizeImageUrl, imageSrcSet } from '@/config/mediaConfig';
import type { PublicUnit } from '../../../../types';

/**
 * The apartment's floor plan as a section of its own, right under the price:
 * the plan itself, large and whole on white, with "View floor plan" to open
 * it full screen (zoom, and the photos placed on it). Nothing without a plan.
 */
export const UnitFloorPlanCard: React.FC<{ unit: PublicUnit; onOpen: () => void }> = ({ unit, onOpen }) => {
  const { t } = useTranslation('developments');
  const url = unit.floorplan?.url;
  if (!url) return null;
  const label = t('explorer.drawer.floorplan', 'Floor plan');

  return (
    <section aria-labelledby="unit-plan-heading" className="space-y-2">
      <h3 id="unit-plan-heading" className="text-sm font-semibold text-slate-900">{label}</h3>
      <button
        type="button"
        onClick={onOpen}
        aria-label={t('explorer.drawer.viewPlan', 'View floor plan')}
        className="group relative block w-full overflow-hidden rounded-[24px] bg-white ring-1 ring-slate-900/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <img
          src={optimizeImageUrl(url, { width: 960 })}
          srcSet={imageSrcSet(url, [480, 960, 1280]) || undefined}
          sizes="(min-width: 768px) 460px, 100vw"
          alt={`${label} · ${t('explorer.apt', 'Apt')} ${unit.unitNumber}`}
          loading="lazy"
          className="aspect-[4/3] w-full object-contain p-3 transition-transform duration-500 group-active:scale-[0.99] motion-reduce:transition-none"
        />
        <span className="thumb-glass-tint absolute bottom-3 right-3 inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 text-sm font-semibold">
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
          {t('explorer.drawer.viewPlan', 'View floor plan')}
        </span>
      </button>
    </section>
  );
};
