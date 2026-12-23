/**
 * The below-fold sections' queries, each defined once: the section that shows
 * the data and the page's idle-time prefetch use the same key, request and
 * shaping, so whichever runs first fills the cache with what the section
 * expects. Only lazy code imports this file, so it stays out of the page chunk.
 */
import type { Agency, Agent } from '@/src/shared/types';
import { calcScore, getTopAgents } from '@/src/features/agents';
import { calcAgencyScore, getTopAgencies } from '@/src/features/agencies';
import { articleKeys, fetchLatestNews } from '@/src/features/blog';
import { podium } from '../../domain/leaderboard';
import { FALLBACK_NEWS, toNewsItems, type NewsItem } from '../../domain/news';
import type { Testimonial } from '../../domain/testimonials';
import { homeKeys } from '../../data/homeKeys';
import { getTestimonials } from '../../data/testimonialsApi';
import { withCountryCovers } from '../../data/newsCovers';

// The popular-cities pool is the cities feature's query; re-exported for the prefetch.
export { featuredCityPoolQuery } from '@/src/features/cities';

const MINUTE = 60 * 1000;

/** The agents' leaderboard (10), podium by score. */
export const topAgentsQuery = {
  queryKey: homeKeys.topAgents(),
  queryFn: async (): Promise<Agent[]> => podium<Agent>((await getTopAgents(10)).agents, calcScore),
  staleTime: 10 * MINUTE,
  gcTime: 30 * MINUTE,
  retry: 1,
};

/** The agencies' leaderboard (10), podium by score, then by listings. */
export const topAgenciesQuery = {
  queryKey: homeKeys.topAgencies(),
  queryFn: async (): Promise<Agency[]> => {
    const data = await getTopAgencies(10);
    return podium<Agency>(data.agencies || [], calcAgencyScore, (a, b) => (b.totalProperties || 0) - (a.totalProperties || 0));
  },
  staleTime: 10 * MINUTE,
  gcTime: 30 * MINUTE,
  retry: 1,
};

export const testimonialsQuery = {
  queryKey: homeKeys.testimonials(),
  queryFn: (): Promise<Testimonial[]> => getTestimonials(),
  staleTime: 10 * MINUTE,
  gcTime: 30 * MINUTE,
  retry: 1,
};

/** 50 news articles (or the sample stories), with Wikipedia covers where an article has none. */
export const newsQuery = {
  queryKey: articleKeys.news(),
  queryFn: async (): Promise<NewsItem[]> => {
    let items: NewsItem[];
    try {
      const data = await fetchLatestNews(50);
      const articles = toNewsItems(data.articles || []);
      items = articles.length > 0 ? articles : FALLBACK_NEWS;
    } catch {
      items = FALLBACK_NEWS;
    }
    return withCountryCovers(items);
  },
  staleTime: 15 * MINUTE,
  gcTime: 60 * MINUTE,
  retry: 1,
};
