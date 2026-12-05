/** The agents directory's rules: search, filters, order, and which agent a link names. */

/** The fields the directory reads from an agent. */
export interface DirectoryAgent {
  id: string;
  agentId?: string;
  userId?: string;
  name: string;
  bio?: string;
  city?: string;
  country?: string;
  officeAddress?: string;
  serviceAreas?: string[];
  specializations?: string[];
  languages?: string[];
  rating?: number;
  yearsOfExperience?: number;
  propertiesSold?: number;
  averageprice?: number;
  licenseVerified?: boolean;
  activeListings?: number;
}

/** Countries a location search understands, by key (e.g. `north-macedonia`). */
export type CountryTable = Record<string, { name: string; code: string }>;

export type SortOption = 'rating' | 'experience' | 'sales' | 'recent' | 'name' | 'licensed';
export type SearchTab = 'all' | 'name' | 'location' | 'specialization';
export type PriceFocus = 'all' | 'luxury' | 'mid' | 'affordable';

export interface DirectoryFilters {
  propertyTypes: string[];
  minRating: number;
  minExperience: number;
  languages: string[];
  priceRange: PriceFocus;
  licensedOnly: boolean;
}

export const EMPTY_FILTERS: DirectoryFilters = {
  propertyTypes: [], minRating: 0, minExperience: 0, languages: [], priceRange: 'all', licensedOnly: false,
};

export const SPECIALIZATION_TYPES = ['Luxury', 'Commercial', 'Residential', 'Investment', 'New Construction', 'Foreclosures'] as const;

/** How many agents the grid shows at first, and how many more each "show more" adds. */
export const PAGE_STEP = 9;


/** The agent works in the place asked for: city, country, office, service areas, or a Balkan country's name, code or key. */
export const matchesLocation = (agent: DirectoryAgent, query: string, countries: CountryTable): boolean => {
  const q = query.toLowerCase().trim();
  const city = (agent.city || '').toLowerCase();
  const country = (agent.country || '').toLowerCase();
  const officeAddress = (agent.officeAddress || '').toLowerCase();
  const serviceAreas = (agent.serviceAreas || []).map(s => s.toLowerCase());
  if (city.includes(q) || country.includes(q) || officeAddress.includes(q)) return true;
  if (serviceAreas.some(area => area.includes(q))) return true;
  return Object.entries(countries).some(([key, data]) => {
    const countryName = data.name.toLowerCase();
    const countryCode = data.code.toLowerCase();
    const asksForCountry = q === countryName || q === countryCode || q === key
      || countryName.includes(q) || q.includes(key.replace(/-/g, ' '));
    return asksForCountry && (
      country === countryName || country === countryCode || country === key
      || country.includes(key) || key.includes(country)
      || serviceAreas.some(area => area.includes(countryName) || area.includes(key) || area.includes(countryCode))
    );
  });
};

const matchesSearch = (agent: DirectoryAgent, query: string, tab: SearchTab, countries: CountryTable): boolean => {
  const name = (agent.name || '').toLowerCase();
  const specializations = (agent.specializations || []).map(s => s.toLowerCase()).join(' ');
  switch (tab) {
    case 'name': return name.includes(query);
    case 'location': return matchesLocation(agent, query, countries);
    case 'specialization': return specializations.includes(query);
    default:
      return name.includes(query)
        || matchesLocation(agent, query, countries)
        || specializations.includes(query)
        || (agent.languages || []).map(l => l.toLowerCase()).join(' ').includes(query)
        || (agent.bio || '').toLowerCase().includes(query);
  }
};

const passesFilters = (agent: DirectoryAgent, filters: DirectoryFilters): boolean => {
  if (filters.propertyTypes.length > 0) {
    const specs = (agent.specializations || []).map(s => s.toLowerCase());
    if (!filters.propertyTypes.some(type => specs.some(spec => spec.includes(type.toLowerCase())))) return false;
  }
  if (filters.minRating > 0 && (agent.rating || 0) < filters.minRating) return false;
  if (filters.minExperience > 0 && (agent.yearsOfExperience || 0) < filters.minExperience) return false;
  if (filters.languages.length > 0) {
    const langs = (agent.languages || []).map(l => l.toLowerCase());
    if (!filters.languages.some(lang => langs.includes(lang.toLowerCase()))) return false;
  }
  const avgPrice = agent.averageprice || 0;
  if (filters.priceRange === 'luxury' && avgPrice < 500000) return false;
  if (filters.priceRange === 'mid' && (avgPrice < 150000 || avgPrice > 500000)) return false;
  if (filters.priceRange === 'affordable' && avgPrice > 150000) return false;
  return !(filters.licensedOnly && !agent.licenseVerified);
};

const compareBy = (sortBy: SortOption) => (a: DirectoryAgent, b: DirectoryAgent): number => {
  switch (sortBy) {
    case 'rating': return (b.rating || 0) - (a.rating || 0);
    case 'experience': return (b.yearsOfExperience || 0) - (a.yearsOfExperience || 0);
    case 'sales': return (b.propertiesSold || 0) - (a.propertiesSold || 0);
    case 'name': return a.name.localeCompare(b.name);
    case 'licensed': {
      const licensed = (b.licenseVerified ? 1 : 0) - (a.licenseVerified ? 1 : 0);
      return licensed !== 0 ? licensed : (b.rating || 0) - (a.rating || 0);
    }
    default: return 0;
  }
};

/** The agents the directory lists: searched (by tab), filtered and ordered. */
export const directoryAgents = <A extends DirectoryAgent>(
  agents: A[], search: { query: string; tab: SearchTab; countries: CountryTable }, filters: DirectoryFilters, sortBy: SortOption,
): A[] => {
  const query = search.query.toLowerCase().trim();
  return agents
    .filter(agent => !query || matchesSearch(agent, query, search.tab, search.countries))
    .filter(agent => passesFilters(agent, filters))
    .sort(compareBy(sortBy));
};

/** The number on the filters button (each set filter, each chosen type and language). */
export const activeFilterCount = (f: DirectoryFilters): number =>
  f.propertyTypes.length + (f.minRating > 0 ? 1 : 0) + (f.minExperience > 0 ? 1 : 0)
  + f.languages.length + (f.priceRange !== 'all' ? 1 : 0) + (f.licensedOnly ? 1 : 0);

/** "Clear all" is offered once a filter the panel shows is set (languages have no control there). */
export const canClearFilters = (f: DirectoryFilters): boolean =>
  f.propertyTypes.length > 0 || f.minRating > 0 || f.minExperience > 0 || f.priceRange !== 'all' || f.licensedOnly;

export const togglePropertyType = (f: DirectoryFilters, type: string): DirectoryFilters => ({
  ...f,
  propertyTypes: f.propertyTypes.includes(type) ? f.propertyTypes.filter(t => t !== type) : [...f.propertyTypes, type],
});

/** The listed agent a link names (by agent id, record id or user id). */
export const findListedAgent = <A extends Pick<DirectoryAgent, 'agentId' | 'id' | 'userId'>>(agents: A[], ref: string): A | undefined =>
  agents.find(a => a.agentId === ref || a.id === ref || a.userId === ref);

export const totalActiveListings = (agents: Pick<DirectoryAgent, 'activeListings'>[]): number =>
  agents.reduce((sum, agent) => sum + (agent.activeListings || 0), 0);
