import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { NEWS_COUNTRIES, newsInCountry, type NewsItem } from '../../domain/news';
import { shuffled } from '../../domain/shuffle';
import { newsQuery } from '../queries/homeQueries';

export type { NewsItem };

export function useRealEstateNews() {
  const [selectedCountry, setSelectedCountry] = useState('All');
  const { data: allNews = [], isPending } = useQuery(newsQuery);

  // Unique id per mount so news re-shuffles every time the section appears
  const mountId = useRef(Math.random());

  const filteredNews = useMemo(
    () => shuffled(newsInCountry(allNews, selectedCountry)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedCountry, allNews, mountId.current],
  );

  return {
    news: filteredNews,
    allNews,
    countries: NEWS_COUNTRIES,
    selectedCountry,
    setSelectedCountry,
    isLoading: isPending,
  };
}
