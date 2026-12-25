/** The contact form's choices: subjects, and the pages and placements an advertiser can ask for. */
export const AD_PAGE_OPTIONS = [
  { value: 'all', label: 'All pages' },
  { value: 'home', label: 'Home' },
  { value: 'search', label: 'Search results' },
  { value: 'rentals', label: 'Rentals' },
  { value: 'property-details', label: 'Property details' },
  { value: 'agents', label: 'Agents' },
  { value: 'agencies', label: 'Agencies' },
  { value: 'business-directory', label: 'Business directory' },
  { value: 'blog', label: 'Blog' },
  { value: 'guides', label: 'Guides' },
];

export const AD_PLACEMENT_OPTIONS = [
  { value: 'in-content', label: 'In content (leaderboard)' },
  { value: 'sidebar', label: 'Sidebar (skyscraper)' },
  { value: 'sticky-bottom', label: 'Sticky bottom bar' },
  { value: 'sticky-top', label: 'Sticky top bar' },
  { value: 'header', label: 'Header' },
  { value: 'footer', label: 'Footer' },
];

export const SUBJECT_OPTIONS = [
  { value: 'general', labelKey: 'contact:subjects.general' },
  { value: 'buying', labelKey: 'contact:subjects.buying' },
  { value: 'selling', labelKey: 'contact:subjects.selling' },
  { value: 'agency', labelKey: 'contact:subjects.agency' },
  { value: 'support', labelKey: 'contact:subjects.support' },
  { value: 'partnership', labelKey: 'contact:subjects.partnership' },
  { value: 'advertising', labelKey: 'contact:subjects.advertising', fallback: 'Advertising / Ad placement' },
] as const;
