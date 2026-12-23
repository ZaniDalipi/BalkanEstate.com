import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNeighbourhoodFacts } from '../../../hooks/useSuburbQueries';
import { factsFor } from '../../../../domain/neighbourhoodFacts';
import NeighbourhoodFactsSkeleton from './NeighbourhoodFactsSkeleton';
import NeighbourhoodAbout from './NeighbourhoodAbout';
import NeighbourhoodKeyFacts from './NeighbourhoodKeyFacts';
import NeighbourhoodAmenityGrid from './NeighbourhoodAmenityGrid';

interface Props {
  city: string;
  country: string;
  name: string;
}

/** "About the neighbourhood": sourced facts under the estimated market stats. */
const NeighbourhoodFactsSection: React.FC<Props> = ({ city, country, name }) => {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const { data, isLoading, isError, refetch, isFetching } = useNeighbourhoodFacts(city, country);
  const facts = factsFor(data, name);

  return (
    <section aria-label={t('exploreCities:ui.neighbourhoodFacts.title', 'About the neighbourhood')} className="flex flex-col gap-2">
      <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wide">
        {t('exploreCities:ui.neighbourhoodFacts.title', 'About the neighbourhood')}
      </h4>

      {isLoading || (isError && isFetching) ? (
        <NeighbourhoodFactsSkeleton />
      ) : isError ? (
        <div role="alert" className="flex items-center justify-between gap-2 text-[11px] text-neutral-500">
          {t('exploreCities:ui.neighbourhoodFacts.loadFailed', 'Could not load neighbourhood facts.')}
          <button
            type="button"
            onClick={() => refetch()}
            className="min-h-[44px] px-3 font-semibold text-blue-600 hover:underline"
          >
            {t('exploreCities:ui.neighbourhoodFacts.tryAgain', 'Try again')}
          </button>
        </div>
      ) : !facts ? (
        <p className="text-[11px] text-neutral-400">
          {t('exploreCities:ui.neighbourhoodFacts.noFacts', 'No sourced facts for this neighbourhood yet.')}
        </p>
      ) : (
        <motion.div
          className="flex flex-col gap-3"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <NeighbourhoodAbout facts={facts} name={name} />
          <NeighbourhoodKeyFacts facts={facts} />
          <NeighbourhoodAmenityGrid amenities={facts.amenities} />
          <a
            href={facts.osmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-neutral-400 hover:underline"
          >
            {t('exploreCities:ui.neighbourhoodFacts.sourceOsm', 'Places and area: © OpenStreetMap contributors')} ↗
          </a>
        </motion.div>
      )}
    </section>
  );
};

export default NeighbourhoodFactsSection;
