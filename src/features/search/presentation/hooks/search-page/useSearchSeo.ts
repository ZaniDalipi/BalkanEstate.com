import { useMemo } from 'react';
import type { TFunction } from 'i18next';
import type { Filters } from '@/types';
import { generateSearchSEODescription, generateSearchSEOTitle } from '@/src/components/seo/seoKeywords';

/** The page's title and description, from the form's place and type (keyword-optimised). */
export function useSearchSeo(filters: Filters, t: TFunction) {
    const country = filters.country && filters.country !== 'any' ? filters.country : undefined;
    const propertyType = filters.propertyType && filters.propertyType !== 'any' ? filters.propertyType : undefined;
    const query = filters.query || undefined;

    const seoTitle = useMemo(
        () => generateSearchSEOTitle({ country, city: query, propertyType, query }, t),
        [country, query, propertyType, t],
    );
    const seoDescription = useMemo(() => generateSearchSEODescription({
        country, city: query, propertyType, query,
        minPrice: filters.minPrice || undefined,
        maxPrice: filters.maxPrice || undefined,
        beds: filters.beds || undefined,
    }, t), [country, query, propertyType, filters.minPrice, filters.maxPrice, filters.beds, t]);

    return { seoTitle, seoDescription };
}
