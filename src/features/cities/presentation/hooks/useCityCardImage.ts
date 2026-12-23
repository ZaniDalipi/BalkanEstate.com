import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CityMarketData } from '@/src/shared/types';
import { cityImageSources } from '../media/cityImage';
import { findWikipediaCityImage } from '../../data/wikipediaImage';

type WikiImageState = 'idle' | 'loading' | 'missing';

/**
 * How far a card's photo chain has got: curated photo → convention city photo
 * → Wikipedia (asked once) → gradient. Owned by the card, so two tabs showing
 * the same city don't share failures.
 */
export function useCityCardImage(city: Pick<CityMarketData, 'city' | 'country' | 'imageUrl'>) {
  /** How far down `sources` we have got. Past the end means all failed. */
  const [sourceIndex, setSourceIndex] = useState(0);
  const [wikiImage, setWikiImage] = useState<string | null>(null);
  const wikiState = useRef<WikiImageState>('idle');
  const mounted = useRef(true);

  useEffect(() => () => { mounted.current = false; }, []);

  // Keyed on the three fields the photo depends on, not on the city object:
  // market data refetches, and a new object with the same photo would restart
  // the chain and flash the image.
  const sources = useMemo(
    () => cityImageSources({ city: city.city, country: city.country, imageUrl: city.imageUrl }, { width: 800, height: 400 }),
    [city.city, city.country, city.imageUrl],
  );

  // A different city in the same card slot starts its own chain.
  useEffect(() => {
    setSourceIndex(0);
    setWikiImage(null);
    wikiState.current = 'idle';
  }, [sources]);

  const libraryFailed = sourceIndex >= sources.length;

  /** This source missed: try the next, and once all have, Wikipedia once. */
  const onError = useCallback(async () => {
    const next = sourceIndex + 1;
    setSourceIndex(next);
    if (next < sources.length) return;
    if (wikiState.current !== 'idle') return;
    wikiState.current = 'loading';
    const src = await findWikipediaCityImage(city.city, city.country);
    // The card may have unmounted while this was in flight.
    if (src && mounted.current) setWikiImage(src);
    wikiState.current = 'missing';
  }, [city.city, city.country, sourceIndex, sources.length]);

  const showWiki = libraryFailed && typeof wikiImage === 'string';
  return {
    src: libraryFailed ? null : sources[sourceIndex],
    wikiImage: showWiki ? wikiImage : null,
    showGradient: libraryFailed && !showWiki,
    onError,
  };
}
