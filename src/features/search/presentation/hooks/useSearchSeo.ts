import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { generateSearchSEODescription, generateSearchSEOTitle } from '@/src/shared/components/seo/seoKeywords';
import type { Filters } from '@/src/shared/types/models';

/** The page's title and description for the search it shows. */
export function useSearchSeo(filters: Filters) {
    const { t } = useTranslation(['search', 'common']);
    return useMemo(() => {
        const place = {
            country: filters.country !== 'any' ? filters.country : undefined,
            city: filters.query || undefined,
            propertyType: filters.propertyType !== 'any' ? filters.propertyType : undefined,
            query: filters.query || undefined,
        };
        return {
            seoTitle: generateSearchSEOTitle(place, t),
            seoDescription: generateSearchSEODescription({
                ...place,
                minPrice: filters.minPrice || undefined,
                maxPrice: filters.maxPrice || undefined,
                beds: filters.beds || undefined,
            }, t),
        };
    }, [filters, t]);
}
