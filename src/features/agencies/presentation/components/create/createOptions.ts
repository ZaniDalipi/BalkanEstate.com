import type { SoftIconName } from '@/src/shared/illustrations';

/** The kinds of agency, specializations and languages the create-agency page offers. */
export const AGENCY_TYPES: ReadonlyArray<{ value: 'standard' | 'luxury' | 'commercial' | 'boutique' | 'team'; label: string; icon: SoftIconName }> = [
  { value: 'standard', label: 'Standard', icon: 'home' },
  { value: 'luxury', label: 'Luxury', icon: 'crown' },
  { value: 'commercial', label: 'Commercial', icon: 'building' },
  { value: 'boutique', label: 'Boutique', icon: 'key' },
  { value: 'team', label: 'Team', icon: 'users' },
];

export const SPECIALIZATION_OPTIONS = [
  'Residential Sales', 'Residential Rentals', 'Commercial Sales', 'Commercial Leasing',
  'Luxury Properties', 'New Developments', 'Land & Plots', 'Vacation Homes',
  'Property Management', 'Investment Properties', 'Relocation Services', 'Appraisals & Valuations',
];

// Common languages spoken in the Balkan region
export const BALKAN_LANGUAGES = [
  'English', 'Serbian', 'Croatian', 'Slovenian', 'Bosnian', 'Macedonian',
  'Albanian', 'Montenegrin', 'Bulgarian', 'Romanian', 'Greek', 'Turkish',
  'Hungarian', 'German', 'Italian', 'French', 'Russian', 'Spanish'
];
