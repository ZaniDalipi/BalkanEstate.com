import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { villaDestinationKeys } from '@/src/shared/query/queryKeys';
import { VILLA_DESTINATIONS, type VillaDestination } from '../../domain/villaDestinations';
import { shuffled } from '../../domain/shuffle';
import { getVillaDestinations } from '../../data/villaDestinationApi';

/**
 * The destinations the villa corridor shows, shuffled once per mount, with
 * the card label, caption and photo credit for each.
 */
export function useVillaDestinations() {
  const { t } = useTranslation(['villas', 'home']);

  // Admin-curated destinations. `getVillaDestinations` already returns [] for
  // an error or an unseeded database, so a failure degrades to the built-in
  // list rather than an empty corridor. The key is the root the admin
  // invalidates after an edit, so a curated change reaches the home page.
  const { data: curated } = useQuery({
    queryKey: villaDestinationKeys.public(),
    queryFn: () => getVillaDestinations(),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });

  /*
   * Places without a query are dropped (an empty list renders no section), and
   * the rest are shuffled: the corridor walks the list in order, so with a
   * couple of hundred destinations the last ones would only surface after a
   * whole cycle. The shuffle works on a copy; the source arrays are shared.
   * The corridor's "no two cards show the same place" guarantee depends on
   * distinct indices, not on what sits at each, so it is unaffected.
   */
  const destinations = useMemo(() => {
    const source = curated && curated.length > 0 ? curated : VILLA_DESTINATIONS;
    return shuffled(source.filter((d) => d.query.trim().length > 0));
  }, [curated]);

  const captionFor = useCallback(
    (dest: VillaDestination) => t(`villas:destinations.${dest.id}`, dest.fallback),
    [t],
  );

  const labelFor = useCallback(
    (dest: VillaDestination) =>
      t('villas:destinationsHero.cardLabel', 'Luxury villas in {{place}}, {{country}}', {
        place: t(`villas:destinations.${dest.id}`, dest.fallback),
        country: dest.country,
      }),
    [t],
  );

  /*
   * Whoever the picture belongs to. A curated photo carries its credit line
   * verbatim (pasted in the admin or written by the stock import; not
   * translated, a name and a source are the same in every language), and an
   * admin's own upload has none. The seeded city photographs came from
   * Wikimedia, the same credit the city pages show.
   */
  const creditFor = useCallback(
    (dest: VillaDestination): string | undefined => {
      if (dest.imageUrl) return dest.imageCredit || undefined;
      return dest.imageCity ? t('villas:destinationsHero.photoWikimedia', '© Wikimedia Commons') : undefined;
    },
    [t],
  );

  return { destinations, labelFor, captionFor, creditFor };
}
