import React from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import type { Property } from '@/src/shared/types/models';
import { SEO } from '@/src/shared/components/seo';
import { generatePropertySlug } from '@/src/shared/utils/slug';
import { searchItemList } from '../../../domain/searchJsonLd';

/** The thin progress bar across the top while listings load. */
export const SearchProgressBar: React.FC = () => {
  const { t } = useTranslation(['search']);
  return (
    <div
      className="fixed top-0 left-0 right-0 z-[9999] h-0.5 overflow-hidden"
      role="progressbar"
      aria-label={t('search:ui.searchPage.loadingProperties', 'Loading properties')}
    >
      <div className="h-full bg-blue-600" style={{ animation: 'search-progress 2s ease-in-out infinite' }} />
      <style>{`
                        @keyframes search-progress {
                            0%   { width: 0%;   margin-left: 0%; }
                            50%  { width: 70%;  margin-left: 15%; }
                            100% { width: 0%;   margin-left: 100%; }
                        }
                    `}</style>
    </div>
  );
};

/**
 * The search page's head: title and description, canonical /search, and the
 * results as ItemList JSON-LD. Filtered views are internal search results
 * (endless combinations, often empty), so only the unfiltered page is
 * indexed. The map and results have no visible title, so the heading is
 * given to assistive tech and crawlers here.
 */
const SearchSeo: React.FC<{ title: string; description: string; listProperties: Property[] }> = ({ title, description, listProperties }) => (
  <>
    <SEO
      title={title}
      description={description}
      canonical={`${window.location.origin}/search`}
      noindex={window.location.search.length > 1}
      type="website"
    />
    <h1 className="sr-only">{title}</h1>
    {listProperties.length > 0 && (
      <Helmet>
        <script type="application/ld+json">
          {JSON.stringify(searchItemList(
            listProperties,
            { name: title, description, origin: window.location.origin, search: window.location.search },
            generatePropertySlug,
          ))}
        </script>
      </Helmet>
    )}
  </>
);

export default SearchSeo;
