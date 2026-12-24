import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageStreamHero } from '@/src/features/home/presentation/components/villas/ImageStreamHero';
import { useIsMobile } from '@/src/shared/hooks/useIsMobile';
import { buildVillaDestinationPath, type VillaDestination } from '../../domain/villaDestinations';
import { useDestinationImages } from '../hooks/useDestinationImages';
import { useVillaDestinations } from '../hooks/useVillaDestinations';
import { corridorGeometry } from './villa-destinations/corridorGeometry';
import DestinationChips from './villa-destinations/DestinationChips';

interface BalkanVillaDestinationsSectionProps {
  onNavigate: (path: string) => void;
}

/**
 * Home-page hero showcasing Balkan villa destinations in a perspective
 * corridor. Both the moving cards and the chips below are real buttons —
 * either one opens that destination's luxury villas.
 *
 * Photos come from the city photo library already seeded by
 * `backend/src/scripts/seedCityImages.ts`; see `domain/villaDestinations.ts`
 * for how a region maps to the city that represents it.
 */
const BalkanVillaDestinationsSection: React.FC<BalkanVillaDestinationsSectionProps> = ({ onNavigate }) => {
  const { t } = useTranslation(['villas', 'home']);
  const isMobile = useIsMobile();
  // Below `lg` is the app's touch band — the villas page draws the same line.
  const isTouch = useIsMobile(1024);
  const { destinations, labelFor, captionFor, creditFor } = useVillaDestinations();
  const images = useDestinationImages(destinations, labelFor, captionFor, creditFor);

  const openDestination = useCallback((dest: VillaDestination | undefined) => {
    if (dest) onNavigate(buildVillaDestinationPath(dest));
  }, [onNavigate]);
  const handleImageSelect = useCallback(
    (index: number) => openDestination(destinations[index]),
    [destinations, openDestination],
  );

  if (destinations.length === 0) return null;
  const { cards, path, speed, axis } = corridorGeometry(isMobile, isTouch);

  return (
    <section className="bg-white">
      <ImageStreamHero
        images={images}
        onImageSelect={handleImageSelect}
        cards={cards}
        // Slow enough to read a card's name and reach for it before it leaves.
        speed={speed}
        path={path}
        axis={axis}
        // Taller than the corridor strictly needs: a hovered card lifts toward
        // the viewer, and at 540px it was sliced off top and bottom.
        className="h-[520px] w-full sm:h-[720px]"
      >
        {/* Title top, supporting line bottom — the corridor owns the middle
            band. `pointer-events-none` keeps the cards clickable through the gaps. */}
        <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-between py-8 text-center sm:py-10">
          <div className="px-6">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
              {t('villas:destinationsHero.eyebrow', 'Across the Balkans')}
            </p>
            <h2 className="text-balance text-2xl font-medium tracking-tight text-neutral-900 sm:text-4xl">
              {t('villas:destinationsHero.title1', 'Luxury villas,')}
              <br />
              <span style={{ color: 'var(--color-villa-gold-deep)' }}>
                {t('villas:destinationsHero.title2', 'wherever you wander.')}
              </span>
            </h2>
          </div>
          <p className="max-w-md text-balance px-6 text-[13px] text-neutral-500">
            {t('villas:destinationsHero.subtitle', 'From the Sharr mountains to the Adriatic. Pick a place and see the villas waiting there.')}
          </p>
        </div>
      </ImageStreamHero>

      <DestinationChips destinations={destinations} onOpen={openDestination} onSeeAll={() => onNavigate('/villas')} />
    </section>
  );
};

export default BalkanVillaDestinationsSection;
