import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import type { NeighbourhoodFacts } from '@/src/shared/types/suburb.types';
import { pickSummary } from '../../../../domain/neighbourhoodFacts';

/** The Wikipedia description and photo the neighbourhood's OSM tags point to. */
const NeighbourhoodAbout: React.FC<{ facts: NeighbourhoodFacts; name: string }> = ({ facts, name }) => {
  const { t, i18n } = useTranslation();
  const summary = pickSummary(facts.summaries, i18n.language);
  if (!summary && !facts.image) return null;

  return (
    <div className="flex flex-col gap-2">
      {facts.image && (
        <a href={facts.image.pageUrl} target="_blank" rel="noopener noreferrer" className="block">
          <img
            src={optimizeImageUrl(facts.image.url, { width: 320 })}
            alt={t('exploreCities:ui.neighbourhoodFacts.photoOf', { name, defaultValue: 'Photo of {{name}}' })}
            loading="lazy"
            className="w-full h-28 object-cover rounded-lg bg-neutral-100"
          />
        </a>
      )}
      {summary && (
        <p className="text-xs leading-relaxed text-neutral-600">
          {summary.text}{' '}
          <a
            href={summary.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-blue-600 hover:underline whitespace-nowrap"
          >
            {t('exploreCities:ui.neighbourhoodFacts.readOnWikipedia', 'Read on Wikipedia')} ↗
          </a>
        </p>
      )}
    </div>
  );
};

export default NeighbourhoodAbout;
