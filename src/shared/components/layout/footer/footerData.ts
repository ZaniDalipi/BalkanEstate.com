import {
    SearchIcon,
    BuildingOfficeIcon,
    UserGroupIcon,
    BuildingLibraryIcon,
    ChatBubbleLeftRightIcon,
    UserCircleIcon,
    MapPinIcon,
    ChartBarIcon,
} from '../../../icons';
import { paths } from '@/src/app/router/paths';
import type { AppView } from '@/src/shared/types/models';

export interface FooterLink {
    icon: typeof SearchIcon;
    labelKey: string;
    /** A sidebar view the link opens. */
    view?: AppView;
    /** A page that is not a sidebar view. */
    to?: string;
}

/** English fallbacks for footer link keys added after the locale files. */
export const FOOTER_LINK_FALLBACKS: Record<string, string> = {
    'links.buyingGuides': 'Buying Guides',
    'links.mortgageCalculator': 'Mortgage Calculator',
    'links.propertyByCountry': 'Property by country',
    'links.propertyPrices': 'Property prices',
};

export const BUYER_LINKS: FooterLink[] = [
    { icon: SearchIcon, labelKey: 'links.searchProperties', view: 'search' },
    { icon: SearchIcon, labelKey: 'links.propertyByCountry', to: paths.market('sale') },
    { icon: ChartBarIcon, labelKey: 'links.propertyPrices', to: paths.prices() },
    { icon: MapPinIcon, labelKey: 'links.exploreCities', view: 'explore-cities' },
    { icon: BuildingLibraryIcon, labelKey: 'links.buyingGuides', view: 'guides' },
    { icon: ChartBarIcon, labelKey: 'links.mortgageCalculator', view: 'mortgage-calculator' },
    { icon: UserGroupIcon, labelKey: 'links.findAgents', view: 'agents' },
    { icon: ChartBarIcon, labelKey: 'links.valuation', view: 'valuation' },
    { icon: BuildingLibraryIcon, labelKey: 'links.browseAgencies', view: 'agencies' },
    { icon: BuildingLibraryIcon, labelKey: 'links.blog', view: 'blog' },
];

export const SELLER_LINKS: FooterLink[] = [
    { icon: BuildingOfficeIcon, labelKey: 'links.listProperty', view: 'create-listing' },
    { icon: ChartBarIcon, labelKey: 'links.analytics', view: 'account' },
    { icon: ChatBubbleLeftRightIcon, labelKey: 'links.messages', view: 'inbox' },
    { icon: UserCircleIcon, labelKey: 'links.myAccount', view: 'account' },
];

/** `name` is the full name used for guides; `label` is the short display name. */
export const BALKAN_COUNTRIES = [
    { code: 'AL', name: 'Albania', label: 'Albania', flag: '🇦🇱' },
    { code: 'BA', name: 'Bosnia and Herzegovina', label: 'Bosnia', flag: '🇧🇦' },
    { code: 'BG', name: 'Bulgaria', label: 'Bulgaria', flag: '🇧🇬' },
    { code: 'HR', name: 'Croatia', label: 'Croatia', flag: '🇭🇷' },
    { code: 'GR', name: 'Greece', label: 'Greece', flag: '🇬🇷' },
    { code: 'XK', name: 'Kosovo', label: 'Kosovo', flag: '🇽🇰' },
    { code: 'ME', name: 'Montenegro', label: 'Montenegro', flag: '🇲🇪' },
    { code: 'MK', name: 'North Macedonia', label: 'N. Macedonia', flag: '🇲🇰' },
    { code: 'RO', name: 'Romania', label: 'Romania', flag: '🇷🇴' },
    { code: 'RS', name: 'Serbia', label: 'Serbia', flag: '🇷🇸' },
] as const;
