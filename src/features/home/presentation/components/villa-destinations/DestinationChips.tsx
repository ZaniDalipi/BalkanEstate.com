import React from 'react';
import { useTranslation } from 'react-i18next';
import type { VillaDestination } from '../../../domain/villaDestinations';

/**
 * How many chips the phone row shows before "see all" takes over: about
 * three rows, a shortcut that doesn't bury the rest of the page.
 */
const MOBILE_CHIP_LIMIT = 12;

const CHIP = 'min-h-[44px] touch-manipulation rounded-full px-4 py-2.5 text-[13px] shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-villa-gold)]';

/**
 * The touch fallback under the corridor: hover-to-pause doesn't exist on a
 * phone, so tapping a moving card there is mostly luck. Capped, each chip a
 * 44px target; the rest of the places come round on the cards, and the villas
 * page has the full row.
 */
const DestinationChips: React.FC<{
  destinations: VillaDestination[];
  onOpen: (dest: VillaDestination) => void;
  onSeeAll: () => void;
}> = ({ destinations, onOpen, onSeeAll }) => {
  const { t } = useTranslation(['villas', 'home']);
  return (
    <div className="mx-auto flex max-w-4xl flex-wrap justify-center gap-2 px-4 pb-8 pt-4 sm:hidden">
      {destinations.slice(0, MOBILE_CHIP_LIMIT).map((dest) => (
        <button
          key={dest.id}
          type="button"
          onClick={() => onOpen(dest)}
          className={`${CHIP} border border-black/[0.08] bg-white font-medium text-neutral-600`}
        >
          {t(`villas:destinations.${dest.id}`, dest.fallback)}
        </button>
      ))}
      <button
        type="button"
        onClick={onSeeAll}
        className={`${CHIP} border border-[var(--color-villa-gold)]/40 bg-[var(--color-villa-gold)]/10 font-semibold text-[var(--color-villa-gold-deep)]`}
      >
        {t('villas:destinationsHero.seeAll', 'See all')}
      </button>
    </div>
  );
};

export default DestinationChips;
