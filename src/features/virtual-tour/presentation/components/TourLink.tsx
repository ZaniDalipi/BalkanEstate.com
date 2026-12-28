import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink, Rotate3d } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface TourLinkProps {
  /** A checked http(s) address. */
  href: string;
  /** There are 360° rooms here too: this is the second way in, and says it leads elsewhere. */
  second?: boolean;
}

/** "Open the 360° tour" for a tour on another site (Matterport, Kuula, …), in a new tab. */
export const TourLink: React.FC<TourLinkProps> = ({ href, second }) => {
  const { t } = useTranslation('virtualTour');
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        second ? 'border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50' : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700',
        'inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2'
      )}
    >
      <Rotate3d className="h-5 w-5" aria-hidden="true" />
      {second ? t('viewer.openElsewhere', 'Open the tour on another site') : t('viewer.open', 'Open the 360° tour')}
      <ExternalLink className="h-4 w-4 opacity-80" aria-hidden="true" />
      <span className="sr-only">{t('viewer.newTab', '(opens in a new tab)')}</span>
    </a>
  );
};
