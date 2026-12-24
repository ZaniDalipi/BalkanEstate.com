import React from 'react';
import { SEO } from '@/src/shared/components/seo';
import type { AgencyDetail } from '../../../domain/agencyTypes';
import { useAgencyT } from '../../hooks/detail/useAgencyT';

/** The agency page's title, description, canonical URL and structured data (with its rating). */
const AgencySeo: React.FC<{ agency: AgencyDetail; slug?: string }> = ({ agency, slug }) => {
  const t = useAgencyT();
  const city = agency.city || 'the Balkans';
  const title = t('agencyDetails:seo.title', { name: agency.name, defaultValue: `${agency.name} - Real Estate Agency` })
    + (agency.city ? ` - ${agency.city}` : '') + (agency.country ? `, ${agency.country}` : '');
  const description = agency.description || t('agencyDetails:seo.description', {
    name: agency.name,
    city,
    properties: agency.totalProperties || 0,
    agents: agency.totalAgents || 0,
    defaultValue: `${agency.name} is a trusted real estate agency in ${city}. Browse ${agency.totalProperties || 0} listings and connect with ${agency.totalAgents || 0} professional agents.`,
  });

  return (
    <SEO
      title={title}
      description={description}
      canonical={`${typeof window !== 'undefined' ? window.location.origin : ''}/agencies/${slug}`}
      image={agency.logo || agency.coverImage}
      type="website"
      agency={{
        name: agency.name,
        logo: agency.logo,
        description: agency.description,
        address: agency.address,
        city: agency.city,
        country: agency.country,
        phone: agency.phone,
        email: agency.email,
        rating: agency.rating,
        totalReviews: agency.totalReviews,
        totalProperties: agency.totalProperties,
        totalAgents: agency.totalAgents,
        website: agency.website,
        yearsFounded: agency.yearsInBusiness,
      }}
    />
  );
};

export default AgencySeo;
