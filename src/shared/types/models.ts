import type { ListingType, PropertyStatus, RentPeriod } from '@/backend/src/contracts/property';
/**
 * @deprecated Import from '@/src/shared/types' instead for better code organization.
 * This file re-exports all types for backward compatibility.
 *
 * New modular types structure:
 * - User types: @/src/shared/types/user.types
 * - Property types: @/src/shared/types/property.types
 * - Agency types: @/src/shared/types/agency.types
 * - Conversation types: @/src/shared/types/conversation.types
 * - Saved types: @/src/shared/types/saved.types
 * - Promotion types: @/src/shared/types/promotion.types
 * - Location types: @/src/shared/types/location.types
 * - App types: @/src/shared/types/app.types
 */

// The construction state of a listing lives with its validator and resolver.
import type { ConstructionStatus } from '@/shared/property/construction';
export type { ConstructionStatus } from '@/shared/property/construction';

// The shared types below live in their per-domain files; they are re-exported
// here (one definition each) so this file's many importers keep working.
import { UserRole } from './user.types';
import type { Testimonial, User } from './user.types';
import type { Agency, Agent } from './agency.types';
import type { AppView, AuthModalView, ChatMessage, PendingSubscription } from './app.types';
import type { Conversation, Message } from './conversation.types';
import { COUNTRY_BOUNDS } from './location.types';
import type { CountryBounds, MunicipalityData, NominatimResult, SettlementData } from './location.types';
import type { EnergyRating, FloorplanLevel, FloorplanSpot, FurnishingStatus, HeatingType, Orientation, Property, PropertyCondition, PropertyImage, RentalHistoryEntry, Seller, SellerType, ViewType, VisitAvailability } from './property.types';
export { UserRole };
export type { Testimonial, User };
export type { Agency, Agent };
export type { AppView, AuthModalView, ChatMessage, PendingSubscription };
export type { Conversation, Message };
export { COUNTRY_BOUNDS };
export type { CountryBounds, MunicipalityData, NominatimResult, SettlementData };
export type { EnergyRating, FloorplanLevel, FloorplanSpot, FurnishingStatus, HeatingType, Orientation, Property, PropertyCondition, PropertyImage, RentalHistoryEntry, Seller, SellerType, ViewType, VisitAvailability };

// The listing's stored values are the API contract's.
export type { PropertyStatus, ListingType, RentPeriod };

export type { PropertyImageTag } from './property.types';
export { initialFilters } from './property.types';
import type { Filters } from './property.types';
import type { SavedSearch } from './saved.types';
import type { SearchPageState } from './app.types';
export type { Filters, SavedSearch, SearchPageState };
import type { PropertyImageTag, SaleStatusFilter, ListingAuction } from './property.types';
export type { ListingAuction } from './property.types';
export type { SaleStatusFilter } from './property.types';

export type HowItWorksTab = 'getting-started' | 'premium-features' | 'agencies' | 'agents' | 'buyers' | 'sellers';

export interface Achievement {
    id: string;
    title: string;
    description: string;
    icon?: string;
    dateEarned?: string;
    category?: string;
}

/**
 * What the AI assistant understood from the conversation. Every field a
 * listing can be searched by has a slot here, so nothing the user asked for is
 * dropped on the way to the filters. Ranges are min/max pairs: an exact value
 * ("76 m²", "floor 15") is sent with min and max equal. Turned into `Filters`
 * by `aiQueryToFilters`.
 */
export interface AiSearchQuery {
    location?: string;
    country?: string;
    listingType?: ListingType;
    minPrice?: number;
    maxPrice?: number;
    /** Fewest bedrooms; with `maxBeds` equal for an exact count ("2 bedrooms"). */
    beds?: number;
    maxBeds?: number;
    baths?: number;
    livingRooms?: number;
    kitchens?: number;
    minSqft?: number;
    maxSqft?: number;
    minPricePerSqm?: number;
    maxPricePerSqm?: number;
    propertyType?: 'house' | 'apartment' | 'villa' | 'luxury-villa' | 'commercial' | 'parking' | 'land';
    sellerType?: 'agent' | 'private';
    minYearBuilt?: number;
    maxYearBuilt?: number;
    constructionStatus?: ConstructionStatus;
    minParking?: number;
    minFloorNumber?: number;
    maxFloorNumber?: number;
    furnishing?: Exclude<FurnishingStatus, 'any'>;
    heatingType?: Exclude<HeatingType, 'any'>;
    condition?: Exclude<PropertyCondition, 'any'>;
    viewType?: Exclude<ViewType, 'any'>;
    energyRating?: Exclude<EnergyRating, 'any'>;
    orientation?: Exclude<Orientation, 'any'>;
    hasBalcony?: boolean;
    hasTerrace?: boolean;
    hasBasement?: boolean;
    hasGarden?: boolean;
    hasElevator?: boolean;
    hasSecurity?: boolean;
    hasAirConditioning?: boolean;
    hasPool?: boolean;
    petsAllowed?: boolean;
    has360Tour?: boolean;
    hasDiscount?: boolean;
    /** Only homes with an upcoming open house. */
    hasOpenHouse?: boolean;
    /** Only homes going to auction. */
    hasAuction?: boolean;
    maxDaysListed?: number;
    maxDistanceToCenter?: number;
    maxDistanceToSea?: number;
    maxDistanceToSchool?: number;
    maxDistanceToHospital?: number;
    /**
     * Anything else the listing must have, each as "english|translations…"
     * ("floor heating|ngrohje në dysheme|podno grejanje").
     */
    amenities?: string[];
    /** Older name for `amenities`; still read so a cached reply keeps working. */
    features?: string[];
}

/** An imported feed draft prefilled into the create-listing form. */
export interface ImportDraftToPublish {
    draftId: string;
    property: Property;
}

/** The signed-in session (owned by the auth feature's session store). */
export interface AppState {
    onboardingComplete: boolean;
    isAuthenticating: boolean;
    isAuthenticated: boolean;
    isLoadingUserData: boolean;
    currentUser: User | null;
    pendingRedirect: AppView | null; // View to redirect to after auth
    pendingEmailVerification: string | null; // Email requiring verification after signup
    // Session expired modal
    isSessionExpiredModalOpen: boolean;
}

export type AdminSection = 'dashboard' | 'ad-banners' | 'heatmap' | 'users' | 'inquiries' | 'agent-requests' | 'discounts' | 'promotions' | 'promotion-plans' | 'properties' | 'archived-listings' | 'agencies' | 'residences' | 'pricing' | 'activity' | 'settings' | 'site-settings' | 'how-it-works' | 'email-templates' | 'business-listings' | 'articles' | 'villa-approvals' | 'villa-destinations' | 'city-showcase' | 'city-photos' | 'valuation-intelligence';

export type AgencyDashboardSection = 'overview' | 'agents' | 'properties' | 'leads' | 'opportunities' | 'analytics' | 'financial' | 'profile' | 'team';

export type AppAction =
    | { type: 'AUTH_CHECK_START' }
    | { type: 'AUTH_CHECK_COMPLETE', payload: { isAuthenticated: boolean, user: User | null } }
    | { type: 'COMPLETE_ONBOARDING' }
    | { type: 'USER_DATA_LOADING' }
    | { type: 'USER_DATA_SUCCESS' }
    | { type: 'SET_AUTH_STATE', payload: { isAuthenticated: boolean, user: User | null } }
    | { type: 'UPDATE_USER', payload: Partial<User> }
    | { type: 'SET_PENDING_REDIRECT', payload: AppView | null }
    | { type: 'SET_PENDING_EMAIL_VERIFICATION', payload: string | null }
    | { type: 'SET_CURRENT_USER', payload: User }
    | { type: 'SESSION_EXPIRED' }
    | { type: 'HIDE_SESSION_EXPIRED_MODAL' };