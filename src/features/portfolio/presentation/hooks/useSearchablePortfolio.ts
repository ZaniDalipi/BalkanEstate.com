import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/types';
import { countVocabulary, listingFacts, type ListingFacts, type Say } from '../../domain/listingFacts';
import { readPortfolioQuery, saysSomething } from '../../domain/portfolioQuery';
import { searchPortfolio } from '../../domain/portfolioSearch';

/** The listings that match, in their order. What each one says is worked out once per language, and only when searched. */
export function useSearchablePortfolio(listings: readonly Property[], typed: string): readonly Property[] {
  const { t, i18n } = useTranslation(['property', 'search', 'common']);
  const language = i18n?.language;

  const words = useMemo(() => {
    const say: Say = (key, english) => t(key, english);
    const known = new WeakMap<Property, ListingFacts>();
    let vocabulary: Set<string> | undefined;
    return {
      vocabulary: () => (vocabulary ??= countVocabulary(say)),
      facts: (property: Property): ListingFacts => {
        const facts = known.get(property) ?? listingFacts(property, say);
        known.set(property, facts);
        return facts;
      },
    };
    // `t` is new when its namespaces have loaded, and when the language changes.
  }, [t, language]);

  return useMemo(() => {
    if (!typed.trim()) return listings;
    const query = readPortfolioQuery(typed, words.vocabulary());
    if (!saysSomething(query)) return listings;
    return searchPortfolio(listings.map((property) => ({ property, facts: words.facts(property) })), query).map(({ property }) => property);
  }, [listings, typed, words]);
}
