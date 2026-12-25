/**
 * The admin agency edit form: its shape, its empty state, how an agency
 * fills it, and what a save sends. Pure: no React, no requests.
 */
import type { Agency } from '@/src/shared/types/models';

/** The fields an admin edits on an agency. */
export interface AgencyEditForm {
  name: string;
  description: string;
  website: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  country: string;
  zipCode: string;
  lat: number;
  lng: number;
  facebookUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  twitterUrl: string;
  yearsInBusiness: number;
  specialties: string[];
  certifications: string[];
  isFeatured: boolean;
  featuredStartDate: string;
  featuredEndDate: string;
  adRotationOrder: number;
  businessHours: {
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
  };
}

/** The edit form before any agency is opened. */
export const EMPTY_AGENCY_EDIT_FORM: AgencyEditForm = {
  name: '',
  description: '',
  website: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  country: '',
  zipCode: '',
  lat: 0,
  lng: 0,
  facebookUrl: '',
  instagramUrl: '',
  linkedinUrl: '',
  twitterUrl: '',
  yearsInBusiness: 0,
  specialties: [],
  certifications: [],
  isFeatured: false,
  featuredStartDate: '',
  featuredEndDate: '',
  adRotationOrder: 0,
  businessHours: {
    monday: '',
    tuesday: '',
    wednesday: '',
    thursday: '',
    friday: '',
    saturday: '',
    sunday: '',
  },
};

/** An agency as the edit form starts: missing texts empty, dates as yyyy-mm-dd. */
export const agencyEditFormFrom = (agency: Agency): AgencyEditForm => ({
  name: agency.name,
  description: agency.description || '',
  website: agency.website || '',
  phone: agency.phone || '',
  email: agency.email || '',
  address: agency.address || '',
  city: agency.city || '',
  country: agency.country || '',
  zipCode: agency.zipCode || '',
  lat: agency.lat || 0,
  lng: agency.lng || 0,
  facebookUrl: agency.facebookUrl || '',
  instagramUrl: agency.instagramUrl || '',
  linkedinUrl: agency.linkedinUrl || '',
  twitterUrl: agency.twitterUrl || '',
  yearsInBusiness: agency.yearsInBusiness || 0,
  specialties: agency.specialties || [],
  certifications: agency.certifications || [],
  isFeatured: agency.isFeatured || false,
  featuredStartDate: agency.featuredStartDate ? agency.featuredStartDate.split('T')[0] : '',
  featuredEndDate: agency.featuredEndDate ? agency.featuredEndDate.split('T')[0] : '',
  adRotationOrder: agency.adRotationOrder || 0,
  businessHours: {
    monday: agency.businessHours?.monday || '',
    tuesday: agency.businessHours?.tuesday || '',
    wednesday: agency.businessHours?.wednesday || '',
    thursday: agency.businessHours?.thursday || '',
    friday: agency.businessHours?.friday || '',
    saturday: agency.businessHours?.saturday || '',
    sunday: agency.businessHours?.sunday || '',
  },
});

/** What a save sends: the form without empty specialty and certification lines. */
export const sanitizedAgencyForm = (form: AgencyEditForm): AgencyEditForm => ({
  ...form,
  specialties: form.specialties.filter(s => s),
  certifications: form.certifications.filter(s => s),
});

export const formatAdminDate = (dateString: string) =>
  new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
