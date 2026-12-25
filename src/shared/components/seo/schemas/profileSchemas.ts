import { BASE_URL } from '../seoConfig';
import type { SeoAgency, SeoAgent } from '../seoTypes';
import { aggregateRating, listingsOffer } from './schemaParts';

// Generate JSON-LD Schema for Real Estate Agencies (with AggregateRating)
export function generateAgencySchema(agency: SeoAgency | undefined, lang: string) {
  if (!agency) return {};

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: agency.name,
    description: agency.description,
    inLanguage: lang,
    logo: agency.logo,
    image: agency.logo,
    ...(agency.address && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: agency.address,
        ...(agency.city && { addressLocality: agency.city }),
        ...(agency.country && { addressCountry: agency.country }),
      }
    }),
    ...(agency.phone && { telephone: agency.phone }),
    ...(agency.email && { email: agency.email }),
    ...(agency.website && { url: agency.website }),
    ...(agency.yearsFounded && { foundingDate: String(agency.yearsFounded) }),
    ...(agency.totalAgents && { numberOfEmployees: agency.totalAgents }),
    ...(agency.totalProperties && { makesOffer: listingsOffer(agency.totalProperties) }),
    areaServed: {
      '@type': 'GeoCircle',
      geoMidpoint: {
        '@type': 'GeoCoordinates',
        latitude: 44.0165,
        longitude: 21.0059
      },
      geoRadius: '500'
    },
    priceRange: '€€-€€€€',
  };

  // AggregateRating - critical for rich snippets with stars in SERPs
  const rating = aggregateRating(agency.rating, agency.totalReviews);
  if (rating) schema.aggregateRating = rating;

  return schema;
}

// Generate JSON-LD Schema for Real Estate Agents (Person + AggregateRating)
export function generateAgentSchema(agent: SeoAgent | undefined, lang: string) {
  if (!agent) return {};

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: agent.name,
    inLanguage: lang,
    ...(agent.image && { image: agent.image }),
    ...(agent.description && { description: agent.description }),
    ...(agent.phone && { telephone: agent.phone }),
    ...(agent.email && { email: agent.email }),
    ...(agent.city && agent.country && {
      address: {
        '@type': 'PostalAddress',
        addressLocality: agent.city,
        addressCountry: agent.country,
      }
    }),
    ...(agent.languages && agent.languages.length > 0 && {
      knowsLanguage: agent.languages,
    }),
    ...(agent.specializations && agent.specializations.length > 0 && {
      knowsAbout: agent.specializations,
    }),
    ...(agent.agencyName && {
      worksFor: {
        '@type': 'RealEstateAgent',
        name: agent.agencyName,
        ...(agent.agencySlug && {
          url: `${BASE_URL}/agencies/${agent.agencySlug}`,
        }),
      },
    }),
    ...(agent.activeListings && { makesOffer: listingsOffer(agent.activeListings) }),
    priceRange: '€€-€€€€',
  };

  // AggregateRating for agent - enables star ratings in search results
  const rating = aggregateRating(agent.rating, agent.totalReviews);
  if (rating) schema.aggregateRating = rating;

  return schema;
}
