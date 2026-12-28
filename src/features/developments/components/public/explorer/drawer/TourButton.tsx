import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink, Rotate3d } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { PublicUnit } from '../../../../types';

interface TourButtonProps {
  unit: Pick<PublicUnit, 'virtualTourUrl' | 'tourSource'>;
  /** The apartment has 360° rooms here too: this is the second way in, and says it leads elsewhere. */
  second?: boolean;
}

/**
 * "Open the 360° tour" for an apartment that has one. The tour is another
 * site (Matterport, Kuula, …), so it opens in a new tab; the server only sends
 * plain http(s) links.
 */
export const TourButton: React.FC<TourButtonProps> = ({ unit, second }) => {
  const { t } = useTranslation('developments');
  if (!unit.virtualTourUrl) return null;
  return (
    <div>
      <a
        href={unit.virtualTourUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          second ? 'border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50' : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700',
          'inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2'
        )}
      >
        <Rotate3d className="h-5 w-5" aria-hidden="true" />
        {second ? t('explorer.tour.openElsewhere', 'Open the tour on another site') : t('explorer.tour.open', 'Open the 360° tour')}
        <ExternalLink className="h-4 w-4 opacity-80" aria-hidden="true" />
        <span className="sr-only">{t('explorer.tour.newTab', '(opens in a new tab)')}</span>
      </a>
      {unit.tourSource === 'listing' && (
        <p className="mt-1.5 text-center text-xs text-slate-500">{t('explorer.tour.fromListing', 'From this apartment’s listing.')}</p>
      )}
    </div>
  );
};
