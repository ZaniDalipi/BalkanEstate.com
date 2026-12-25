import React, { createContext, useContext } from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import type { SEOProps } from './seoTypes';
import { DEFAULT_DESCRIPTION, DEFAULT_IMAGE, HREFLANG_LANGUAGES, OG_LOCALE_MAP, SITE_NAME, SITE_ORIGIN } from './seoConfig';
import { canonicalFor, stripLanguage } from './seoUrls';
import { generatePropertySchema, generateVideoSchema } from './schemas/listingSchemas';
import { generateAgencySchema, generateAgentSchema } from './schemas/profileSchemas';
import { generateItemListSchema, generateWebsiteSchema } from './schemas/pageSchemas';

export { canonicalFor, stripLanguage };
export type { SEOProps };

/**
 * Set by the page outlet from the route's `noindex` handle. A page's own SEO
 * cannot switch a private route (account, inbox, checkout) back to indexable.
 */
export const RouteNoindexContext = createContext(false);

export const SEO: React.FC<SEOProps> = ({
  title,
  description = DEFAULT_DESCRIPTION,
  canonical,
  image = DEFAULT_IMAGE,
  type = 'website',
  noindex: pageNoindex = false,
  property,
  agency,
  agent,
  searchResults,
  jsonLd,
  alternates = true,
}) => {
  const { i18n } = useTranslation();
  const routeNoindex = useContext(RouteNoindexContext);
  const noindex = pageNoindex || routeNoindex;
  const currentLang = (i18n.language || 'en').split('-')[0];
  const ogLocale = OG_LOCALE_MAP[currentLang] || 'en_US';

  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  const fullImage = image.startsWith('http') ? image : `${SITE_ORIGIN}${image}`;
  const canonicalUrl = canonicalFor(canonical, currentLang);
  const alternatePath = stripLanguage(new URL(canonicalUrl).pathname);
  const alternateHref = (lang: string) => `${SITE_ORIGIN}/${lang}${alternatePath === '/' ? '' : alternatePath}`;
  const extraJsonLd = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      {noindex ? (
        <meta name="robots" content="noindex, follow" />
      ) : (
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
      )}

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={property ? 'product' : type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={fullImage} />
      <meta property="og:image:alt" content={title || 'BalkanEstateAI - Property for sale in the Balkans'} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:locale" content={ogLocale} />
      {/* Alternate locales for Facebook to discover other language versions */}
      {HREFLANG_LANGUAGES.filter(lang => lang !== currentLang).map(lang => (
        <meta key={`og-alt-${lang}`} property="og:locale:alternate" content={OG_LOCALE_MAP[lang] || 'en_US'} />
      ))}

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={fullImage} />
      <meta name="twitter:image:alt" content={title || 'BalkanEstateAI - Property for sale in the Balkans'} />

      {/* hreflang: the same page in each language, x-default = English.
          Skipped on noindex pages — alternates of a page that is not indexed
          only send crawlers to more pages that are not indexed. */}
      {!noindex && alternates && HREFLANG_LANGUAGES.map(lang => (
        // "me" is the URL prefix for Montenegrin; the hreflang value must be a
        // language tag, so it is sr-ME (Serbian as used in Montenegro).
        <link key={lang} rel="alternate" hrefLang={lang === 'me' ? 'sr-ME' : lang} href={alternateHref(lang)} />
      ))}
      {!noindex && alternates && <link rel="alternate" hrefLang="x-default" href={alternateHref('en')} />}

      {extraJsonLd.map((data, i) => (
        <script key={`jsonld-${i}`} type="application/ld+json">{JSON.stringify(data)}</script>
      ))}

      {/* Open Graph product price tags for property pages */}
      {property?.price && (
        <>
          <meta property="product:price:amount" content={String(property.price)} />
          <meta property="product:price:currency" content={property.currency || 'EUR'} />
          {property.city && <meta property="og:locality" content={property.city} />}
          {property.country && <meta property="og:country-name" content={property.country} />}
        </>
      )}

      {/* Property-specific JSON-LD */}
      {property && (
        <script type="application/ld+json">
          {JSON.stringify(generatePropertySchema(property, fullTitle, description, fullImage, canonicalUrl, currentLang))}
        </script>
      )}

      {/* VideoObject schema for properties with video/virtual tours */}
      {property && (property.videoUrl || property.virtualTour360Url) && (
        <script type="application/ld+json">
          {JSON.stringify(generateVideoSchema(property, fullTitle, description, fullImage, canonicalUrl, currentLang))}
        </script>
      )}

      {/* Agency-specific JSON-LD with AggregateRating */}
      {agency && (
        <script type="application/ld+json">
          {JSON.stringify(generateAgencySchema(agency, currentLang))}
        </script>
      )}

      {/* Agent-specific JSON-LD with AggregateRating */}
      {agent && (
        <script type="application/ld+json">
          {JSON.stringify(generateAgentSchema(agent, currentLang))}
        </script>
      )}

      {/* ItemList schema for search results pages (Zillow-style) */}
      {searchResults && searchResults.length > 0 && (
        <script type="application/ld+json">
          {JSON.stringify(generateItemListSchema(searchResults, fullTitle, description, canonicalUrl))}
        </script>
      )}

      {/* Website-level JSON-LD */}
      {!property && !agency && !agent && !searchResults && (
        <script type="application/ld+json">
          {JSON.stringify(generateWebsiteSchema(currentLang))}
        </script>
      )}
    </Helmet>
  );
};

export default SEO;
