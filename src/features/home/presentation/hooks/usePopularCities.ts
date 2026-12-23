import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CityMarketData } from '@/src/shared/types';
import { featuredCityPoolQuery, findWikipediaCityImage } from '@/src/features/cities';
import { pickDiverseCities } from '../../domain/popularCities';

/**
 * Six cities from as many countries as possible, re-shuffled on every mount,
 * plus a Wikipedia picture for each one without a photo of its own
 * (`null` while looking or when none was found).
 */
export function usePopularCities() {
  const { data: allCities = [], isLoading, isError } = useQuery<CityMarketData[]>({
    ...featuredCityPoolQuery,
    staleTime: 10 * 60 * 1000,
    retry: 2,
  });

  // Unique id per mount so cities re-shuffle every time the section appears
  const mountId = useRef(Math.random());
  const cities = useMemo(
    () => pickDiverseCities(allCities, 6),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allCities, mountId.current],
  );

  const [wikiImages, setWikiImages] = useState<Record<string, string | null>>({});
  const asked = useRef(new Set<string>());
  // A lookup started for an earlier pick finishes even after the pick
  // changes (the next run skips cities already asked); only leaving stops it.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    const fetchMissing = async () => {
      for (const city of cities) {
        if (!mounted.current) return;
        if (city.imageUrl || asked.current.has(city.city)) continue;
        asked.current.add(city.city);
        setWikiImages((prev) => ({ ...prev, [city.city]: null }));
        const src = await findWikipediaCityImage(city.city, city.country);
        if (src && mounted.current) setWikiImages((prev) => ({ ...prev, [city.city]: src }));
      }
    };
    if (cities.length > 0) void fetchMissing();
  }, [cities]);

  return { cities, wikiImages, isLoading, isError };
}
