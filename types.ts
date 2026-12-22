import type { SpaceItem } from './src/shared/property/spaceItems';
import type { ParkingType } from './src/shared/property/typeAttributes';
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

// --- Enums and Simple Types ---
export enum UserRole {
    BUYER = 'buyer',
    PRIVATE_SELLER = 'private_seller',
    AGENT = 'agent',
    ADMIN = 'admin',
    SUPER_ADMIN = 'super_admin',
}

export type PropertyStatus = 'active' | 'pending' | 'sold' | 'rented' | 'draft';
export type ListingType = 'sale' | 'rent';
export type RentPeriod = 'monthly' | 'weekly' | 'daily';

export type { PropertyImageTag } from './src/shared/types/property.types';
import type { PropertyImageTag, SaleStatusFilter, ListingAuction } from './src/shared/types/property.types';
export type { ListingAuction } from './src/shared/types/property.types';
export type { SaleStatusFilter } from './src/shared/types/property.types';

export type AppView = 'home' | 'search' | 'explore-cities' | 'city-dashboard' | 'saved-searches' | 'saved-properties' | 'inbox' | 'account' | 'create-listing' | 'create-rental' | 'rentals' | 'villas' | 'my-listings' | 'agents' | 'agencies' | 'agentProfile' | 'agencyDetail' | 'admin' | 'agency-dashboard' | 'analytics' | 'reset-password' | 'verify-email' | 'valuation' | 'mortgage-calculator' | 'pricing' | 'how-it-works' | 'privacy' | 'terms' | 'cookies' | 'refund' | 'contact' | 'createAgency' | 'createAgencyPayment' | 'createAgencyConfirm' | 'guides' | 'about' | 'business-directory' | 'blog' | 'developments' | 'development-dashboard' | 'market' | 'not-found';

export type HowItWorksTab = 'getting-started' | 'premium-features' | 'agencies' | 'agents' | 'buyers' | 'sellers';

export type AuthModalView = 'login' | 'signup' | 'forgotPassword' | 'forgotPasswordSuccess';

export type SellerType = 'any' | 'agent' | 'private';

// --- Data Models ---

export interface Seller {
    type: 'agent' | 'private';
    name: string;
    avatarUrl?: string;
    /** DiceBear customisation JSON (the avatar the seller built in their profile). */
    avatarOptions?: string;
    /** Steers the generated fallback avatar when the seller never customised one. */
    gender?: 'male' | 'female' | 'other';
    phone: string;
    agencyName?: string;
    agencyLogo?: string;
    agencyId?: string;
    agentId?: string;
}

export interface Testimonial {
    quote: string;
    clientName: string;
    rating: number;
    createdAt?: string;
    userId?: {
        _id: string;
        id?: string;
        name: string;
        avatarUrl?: string;
        avatarOptions?: string;
        gender?: 'male' | 'female' | 'other';
    };
}

export interface User {
    id: string;
    _id?: string; // MongoDB ID (for compatibility)
    name: string;
    email: string;
    avatarUrl?: string;
    avatarOptions?: string; // JSON string of DiceBear avatar customization options
    gender?: 'male' | 'female' | 'other';
    phone: string;
    role: UserRole;
    provider?: 'local' | 'google' | 'facebook' | 'apple';
    hasPassword?: boolean;
    isEmailVerified?: boolean;
    city?: string;
    country?: string;
    address?: string; // Street address for location search
    lat?: number;
    lng?: number;
    agencyName?: string;
    agentId?: string;
    agencyId?: string; // Agency ID for agents
    licenseNumber?: string;
    licenseVerified?: boolean;
    licenseVerificationDate?: Date;
    listingsCount?: number;
    totalListingsCreated?: number;
    testimonials?: Testimonial[];
    isSubscribed: boolean;
    publicKey?: string; // E2E encryption public key (JWK format)
    // Subscription fields (from Subscription document)
    subscriptionPlan?: string; // e.g., 'seller_pro_monthly', 'seller_pro_yearly'
    subscriptionProductName?: string; // Human-readable name
    subscriptionStatus?: 'active' | 'expired' | 'trial' | 'grace' | 'canceled';
    subscriptionExpiresAt?: string | Date;
    subscriptionStartedAt?: string | Date;
    subscriptionRenewalDate?: string | Date;
    subscriptionSource?: 'google' | 'apple' | 'stripe' | 'web';
    subscriptionPrice?: number; // 0 = coupon/free trial
    subscriptionAutoRenewing?: boolean;
    subscriptionCurrency?: string;
    marketStats?: {
        avgDaysOnMarket?: number;
        priceGrowthYoY?: number;
        activityLevel?: string;
    };
    // Agent-related fields (populated when user is an agent)
    languages?: string[];
    specializations?: string[];
    serviceAreas?: string[];
    yearsOfExperience?: number;
    isEnterpriseTier?: boolean;
    // Dual-Role System fields
    availableRoles?: UserRole[];
    activeRole?: UserRole;
    primaryRole?: UserRole;
    // Unified Pro Subscription (15 listings shared across both roles)
    proSubscription?: {
        isActive: boolean;
        plan: 'pro_monthly' | 'pro_yearly';
        expiresAt?: Date | string;
        startedAt?: Date | string;
        totalListingsLimit: number; // Always 15 for Pro
        activeListingsCount: number; // Total active listings (private + agent combined)
        privateSellerCount: number; // Listings posted as private seller
        agentCount: number; // Listings posted as agent
        promotionCoupons?: {
            highlightCoupons: number; // 2 starter highlight coupons for agents
            usedHighlightCoupons: number;
        };
    };
    // Free tier tracking (for non-Pro users)
    freeSubscription?: {
        activeListingsCount: number; // 3 free listings for private sellers
        listingsLimit: number; // Always 3
    };
    // NEW: Unified subscription object (single source of truth)
    subscription?: {
        tier: 'free' | 'pro' | 'agency_owner' | 'agency_agent' | 'buyer';
        status: 'active' | 'canceled' | 'expired' | 'trial';
        plan?: string; // e.g., 'pro_monthly', 'pro_yearly', 'enterprise_yearly'
        productId?: string; // Payment product ID
        listingsLimit: number; // 3 for free, 20 for pro_monthly, 250 for pro_yearly, 500 for enterprise
        activeListingsCount: number;
        privateSellerCount: number;
        agentCount: number;
        listingsCreatedThisMonth?: number; // Monthly counter for listing creation
        monthResetDate?: Date | string; // When the monthly counter resets
        promotionCoupons?: {
            monthly: number;
            available: number;
            used: number;
            featured?: number;
            highlighted?: number;
            premium?: number;
            featuredDuration?: number;
            highlightedDuration?: number;
            premiumDuration?: number;
            rollover?: number;
            lastRefresh?: Date | string;
        };
        savedSearchesLimit?: number;
        totalPaid?: number;
        expiresAt?: Date | string;
        startedAt?: Date | string;
    };
}

export interface Agent extends User {
    userId?: string; // The user ID that properties are linked to (different from agent document id)
    licenseCountry?: string;
    licenseStatus?: 'none' | 'pending' | 'verified' | 'rejected';
    totalSalesValue: number;
    propertiesSold: number;
    activeListings: number;
    rating: number;
    totalReviews?: number;
    bio?: string;
    specializations?: string[];
    yearsOfExperience?: number;
    languages?: string[];
    serviceAreas?: string[];
    websiteUrl?: string;
    facebookUrl?: string;
    instagramUrl?: string;
    linkedinUrl?: string;
    officeAddress?: string;
    officePhone?: string;
    teamSize?: number;
    minPrice?: number;
    maxPrice?: number;
    receiveInquiries?: boolean;
    averageprice?: number;
    certifications?: string[];
    recentsales?: {
        propertyId: string;
        soldPrice: number;
        soldDate: string;
    }[];
    awards?: string[];
    agencyLogo?: string;
    agencySlug?: string;
    agencyGradient?: string;
    agencyCoverImage?: string;
    agencyType?: 'standard' | 'luxury' | 'commercial' | 'boutique' | 'team';
    lat?: number;
    lng?: number;
    score?: number;
    scoreBreakdown?: { rating: number; sales: number; active: number; reviews: number };
}

export interface Agency {
    _id: string;
    slug?: string;
    name: string;
    description?: string;
    logo?: string;
    coverImage?: string;
    email: string;
    phone: string;
    city?: string;
    country?: string;
    address?: string;
    zipCode?: string;
    lat?: number;
    lng?: number;
    website?: string;
    totalProperties: number;
    totalAgents: number;
    yearsInBusiness?: number;
    isFeatured: boolean;
    featuredStartDate?: string;
    featuredEndDate?: string;
    adRotationOrder?: number;
    specializations?: string[];
    specialties?: string[];
    certifications?: string[];
    languages?: string[];
    serviceAreas?: string[];
    facebookUrl?: string;
    instagramUrl?: string;
    linkedinUrl?: string;
    twitterUrl?: string;
    type?: 'standard' | 'luxury' | 'commercial' | 'boutique' | 'team';
    businessHours?: {
        monday?: string;
        tuesday?: string;
        wednesday?: string;
        thursday?: string;
        friday?: string;
        saturday?: string;
        sunday?: string;
    };
    agents?: any[]; // Array of agent objects
    ownerId?: string | { _id: string; name: string; email: string; role?: string }; // Owner user ID (also the creator/admin) - can be populated
    admins?: string[]; // Array of admin user IDs
    invitationCode?: string; // Code required to join agency
    logoPosition?: { x: number; y: number };
    coverPosition?: { x: number; y: number };
    createdAt?: string;
    updatedAt?: string;
    totalListings?: number;
    salesStats?: {
        salesLast12Months: number;
        totalSales: number;
        minPrice: number;
        maxPrice: number;
        averagePrice: number;
    };
    subscription?: {
        status: 'active' | 'trial' | 'expired' | 'canceled';
        startDate?: string;
        expiresAt?: string;
        amount?: number;
        currency?: string;
        autoRenew?: boolean;
        listingsLimit?: number;
    };
    score?: number;
    scoreBreakdown?: { listings: number; team: number; experience: number; featured: number };
}

/**
 * Where on the floor plan a photo was taken from, and which way the camera
 * faced. x/y are percentages of the floor plan image (0–100, origin top-left);
 * angle is degrees clockwise from "up" on the plan (0–359).
 */
export interface FloorplanSpot {
    x: number;
    y: number;
    angle: number;
    /** Index into the listing's floor plans (0 = first floor plan). */
    floor?: number;
}

/** One floor's plan (Floor 1, Floor 2, Attic…). */
export interface FloorplanLevel {
    url: string;
    label?: string;
}

export interface PropertyImage {
    url: string;
    tag: PropertyImageTag;
    /** Camera position on the floor plan, when the seller marked it. */
    floorplanSpot?: FloorplanSpot;
}

export type FurnishingStatus = 'any' | 'furnished' | 'semi-furnished' | 'unfurnished';
export type HeatingType = 'any' | 'central' | 'electric' | 'gas' | 'oil' | 'heat-pump' | 'solar' | 'wood' | 'none';
export type PropertyCondition = 'any' | 'new' | 'excellent' | 'good' | 'fair' | 'needs-renovation';
export type ViewType = 'any' | 'sea' | 'mountain' | 'city' | 'park' | 'garden' | 'street';
export type EnergyRating = 'any' | 'A+' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
export type Orientation = 'any' | 'north' | 'south' | 'east' | 'west' | 'northEast' | 'northWest' | 'southEast' | 'southWest';

export interface VisitAvailability {
    enabled: boolean;
    days: number[];
    startTime: string;
    endTime: string;
    slotDurationMinutes: number;
    notes?: string;
}

export interface Property {
    id: string;
    propertyId?: string; // Custom property ID assigned by agency/agent
    title?: string;
    sellerId: string;
    listingType: ListingType;
    status: PropertyStatus;
    soldAt?: number;
    rentedAt?: number;
    rentedUntil?: number;
    price: number;
    originalPrice?: number; // Original price before any reduction
    priceReducedAt?: number; // Timestamp when price was reduced
    address: string;
    city: string;
    country: string;
    // Present only on the types described by them — a plot of land carries no
    // bedroom count at all, and a garage no living rooms. See `typeAttributes`.
    beds?: number;
    baths?: number;
    livingRooms?: number;
    kitchens?: number;
    diningRooms?: number;
    toilets?: number;
    storageRooms?: number;
    offices?: number;
    sqft: number;
    /** On an under-construction listing this mirrors `expectedCompletionYear`. */
    yearBuilt: number;
    /** Absent = 'ready'. Read through `resolveConstruction`. */
    constructionStatus?: ConstructionStatus;
    /** Only meaningful when `constructionStatus` is 'under-construction'; `null` = no date. */
    expectedCompletionYear?: number | null;
    parking?: number;
    description: string;
    specialFeatures: string[];
    materials: string[];
    amenities: string[];
    tourUrl?: string;
    virtualTour360Url?: string; // URL for 360 virtual tour
    hasVirtualTour360?: boolean; // Flag indicating if 360 virtual tour is available
    videoUrl?: string; // URL for embedded video (YouTube, TikTok, Instagram, Vimeo, or generated)
    generatedVideoUrl?: string; // URL for auto-generated property video
    generatedVideoPublicId?: string; // storage id of the generated video
    generatedVideoFormat?: 'vertical' | 'horizontal' | 'square';
    generatedVideoDuration?: number; // Duration in seconds
    hasGeneratedVideo?: boolean;
    imageUrl: string;
    images?: PropertyImage[];
    lat: number;
    lng: number;
    seller: Seller;
    propertyType: 'house' | 'apartment' | 'villa' | 'luxury-villa' | 'commercial' | 'parking' | 'land' | 'other';
    /** Commercial: how much of the floor area is open plan. */
    openPlanArea?: number;
    /** Homes: hallways / corridors. Absent on listings saved before they were asked. */
    hallways?: number;
    /** Homes: balconies, and their combined area in m². */
    balconies?: number;
    balconyArea?: number;
    /** Homes and premises: terraces, and their combined area in m². */
    terraces?: number;
    terraceArea?: number;
    /** Homes and premises: basement / cellar rooms, and their combined area in m². */
    basementRooms?: number;
    basementArea?: number;
    /** Homes and premises: combined area of the included parking spots, in m². */
    parkingArea?: number;
    /** Each balcony, terrace, basement room and parking spot, optionally named. */
    spaceItems?: SpaceItem[];
    /** Villa / luxury villa: the plot the building stands on, in m². */
    landArea?: number;
    /** Villa / luxury villa: how much of that plot is built over, in m². */
    buildingArea?: number;
    /** Apartment: floor area including its share of walls and common parts, in m². */
    grossArea?: number;
    /** Apartment: the floor area actually walked on, in m². */
    netArea?: number;
    /** Parking: how the space is arranged. Absent on every other type. */
    parkingType?: ParkingType;
    /** Homes: hallways / corridors. (Mirrors src/shared/types/property.types.ts.) */
    hallways?: number;
    /** Homes: balconies, and their combined area in m². */
    balconies?: number;
    balconyArea?: number;
    /** Homes and premises: terraces, and their combined area in m². */
    terraces?: number;
    terraceArea?: number;
    /** Homes and premises: basement / cellar rooms, and their combined area in m². */
    basementRooms?: number;
    basementArea?: number;
    /** Homes and premises: combined area of the included parking spots, in m². */
    parkingArea?: number;
    floorNumber?: number;
    totalFloors?: number;
    floorplanUrl?: string;
    /** Every floor's plan, in order. floorplanUrl mirrors the first for older readers. */
    floorplans?: FloorplanLevel[];
    createdAt?: number;
    lastRenewed?: number;
    views?: number;
    saves?: number;
    inquiries?: number;
    // Dual-role system
    createdAsRole?: UserRole;
    // Advanced property features
    furnishing?: FurnishingStatus;
    heatingType?: HeatingType;
    condition?: PropertyCondition;
    viewType?: ViewType;
    energyRating?: EnergyRating;
    orientation?: Orientation;
    hasBalcony?: boolean;
    hasGarden?: boolean;
    hasElevator?: boolean;
    hasSecurity?: boolean;
    hasAirConditioning?: boolean;
    hasPool?: boolean;
    petsAllowed?: boolean;
    distanceToCenter?: number; // in km
    distanceToSea?: number; // in km
    distanceToSchool?: number; // in km
    distanceToHospital?: number; // in km
    // Promotion fields
    isPromoted?: boolean;
    promotionTier?: 'standard' | 'featured' | 'highlight' | 'premium';
    promotionStartDate?: number;
    promotionEndDate?: number;
    hasUrgentBadge?: boolean;
    // Rental-specific fields
    rentPeriod?: RentPeriod;
    securityDeposit?: number;
    minimumLeaseDuration?: number;
    maximumLeaseDuration?: number;
    availableFrom?: number; // Unix timestamp
    utilitiesIncluded?: boolean;
    internetIncluded?: boolean;
    tenantRequirements?: string[];
    maxOccupants?: number;
    // Daily rental fields (short-stay / luxury villa)
    checkInTime?: string;
    checkOutTime?: string;
    cleaningFee?: number;
    cancellationPolicy?: 'flexible' | 'moderate' | 'strict' | 'non-refundable';
    breakfastIncluded?: boolean;
    towelsIncluded?: boolean;
    parkingIncluded?: boolean;
    // Visit scheduling
    visitAvailability?: VisitAvailability;
    // Rental history
    rentalHistory?: RentalHistoryEntry[];
    // Currency
    currency?: string;
    // Price discount
    hasDiscount?: boolean;
    isNegotiable?: boolean;
    /** Next upcoming open house, only when the owner chose to host one. */
    nextOpenHouse?: { startsAt: string; endsAt: string };
    /** Optional auction details; `null` only when sending "remove the auction". */
    auction?: ListingAuction | null;
    /** Create-only: open houses picked in the listing form, sent once with a new listing. */
    openHouses?: { startsAt: string; endsAt: string; note?: string; capacity?: number }[];
    // External source (imported listings)
    source?: string;
    sourceUrl?: string;
    sourceFetchedAt?: number;
}

export interface RentalHistoryEntry {
    _id: string;
    startDate: number;
    endDate: number;
    monthlyRent: number;
    tenantName?: string;
    notes?: string;
}

export interface Achievement {
    id: string;
    title: string;
    description: string;
    icon?: string;
    dateEarned?: string;
    category?: string;
}

export interface Message {
    id: string;
    senderId: string; // 'user' or seller's user ID
    text?: string;
    imageUrl?: string;
    // E2E Encryption fields
    encryptedMessage?: string;
    encryptedKeys?: Record<string, string>; // userId -> encrypted AES key
    iv?: string;
    timestamp: number;
    isRead: boolean;
}

export interface Conversation {
    id: string;
    propertyId?: string;
    property?: Property;
    buyerId: string;
    sellerId: string;
    buyer?: {
        id: string;
        name: string;
        avatarUrl?: string;
        /** DiceBear customisation JSON, so a participant with no photo still has a face. */
        avatarOptions?: string;
        gender?: 'male' | 'female' | 'other';
    };
    seller?: {
        id: string;
        name: string;
        avatarUrl?: string;
        avatarOptions?: string;
        gender?: 'male' | 'female' | 'other';
        role?: string;
        agencyName?: string;
    };
    participants?: string[]; // user ID and seller ID (for backwards compatibility)
    messages: Message[];
    lastMessage?: Message;
    lastMessageAt?: string | number;
    createdAt: number;
    isRead: boolean;
    buyerUnreadCount: number;
    sellerUnreadCount: number;
}

export interface Filters {
    query: string;
    country: string;
    listingType: 'any' | ListingType;
    minPrice: number | null;
    maxPrice: number | null;
    beds: number | null;
    baths: number | null;
    livingRooms: number | null;
    minSqft: number | null;
    maxSqft: number | null;
    sortBy: string;
    sellerType: SellerType;
    propertyType: 'any' | 'house' | 'apartment' | 'villa' | 'luxury-villa' | 'commercial' | 'parking' | 'land' | 'other';
    // Advanced filters
    minYearBuilt: number | null;
    maxYearBuilt: number | null;
    minParking: number | null;
    furnishing: FurnishingStatus;
    heatingType: HeatingType;
    condition: PropertyCondition;
    viewType: ViewType;
    energyRating: EnergyRating;
    hasBalcony: boolean | null;
    /** Absent on searches saved before it existed: read as null. */
    hasTerrace?: boolean | null;
    hasBasement?: boolean | null;
    hasGarden: boolean | null;
    hasElevator: boolean | null;
    hasSecurity: boolean | null;
    hasAirConditioning: boolean | null;
    hasPool: boolean | null;
    petsAllowed: boolean | null;
    /** Optional: only listings with a terrace. Unset in filters saved before it existed. */
    hasTerrace?: boolean | null;
    /** Optional: only listings with a basement / cellar. Unset in filters saved before it existed. */
    hasBasement?: boolean | null;
    has360Tour: boolean | null; // Filter for properties with 360 virtual tour
    hasDiscount: boolean | null; // Filter for properties with price reduction
    hasPriceIncrease: boolean | null; // Filter for properties with price increase
    hasOpenHouse?: boolean | null; // Optional: only homes with an upcoming open house
    openHouseWeekend?: boolean | null; // Optional: an open house this weekend (visitor's weekend)
    openHouseThisWeek?: boolean | null; // Optional: an open house from now to the end of Sunday
    hasAuction?: boolean | null; // Optional: only homes going to auction
    auctionWithinDays?: number | null; // Optional: auction within N days
    minPricePerSqm: number | null; // Filter by min price per square meter
    maxPricePerSqm: number | null; // Filter by max price per square meter
    maxDaysListed: number | null; // Filter by max days since listing (e.g., 1, 3, 7, 30)
    minFloorNumber: number | null;
    maxFloorNumber: number | null;
    maxDistanceToCenter: number | null; // in km
    maxDistanceToSea: number | null; // in km
    maxDistanceToSchool: number | null; // in km
    maxDistanceToHospital: number | null; // in km
    amenities: string[]; // Array of amenity tags to filter by
    saleStatus?: SaleStatusFilter; // Unset in filters saved before it existed; read as 'available'
    /** Unset in filters saved before it existed; read as 'any'. */
    constructionStatus?: 'any' | ConstructionStatus;
    /** Minimum number of kitchens. Unset in filters saved before it existed. */
    minKitchens?: number | null;
    /** Leave out listings whose distance is unknown when a distance filter is set. Set by AI search. */
    requireKnownDistances?: boolean;
    /** Direction the property faces. Unset in filters saved before it existed; read as 'any'. */
    orientation?: Orientation;
    /** Most bedrooms; equal to `beds` for an exact count. Set by AI search; cleared when bedrooms are picked by hand. */
    maxBeds?: number | null;
}

export const initialFilters: Filters = {
    query: '',
    country: 'any',
    listingType: 'sale',
    minPrice: null,
    maxPrice: null,
    beds: null,
    baths: null,
    livingRooms: null,
    minSqft: null,
    maxSqft: null,
    sortBy: 'newest',
    sellerType: 'any',
    propertyType: 'any',
    // Advanced filters
    minYearBuilt: null,
    maxYearBuilt: null,
    minParking: null,
    furnishing: 'any',
    heatingType: 'any',
    condition: 'any',
    viewType: 'any',
    energyRating: 'any',
    hasBalcony: null,
    hasTerrace: null,
    hasBasement: null,
    hasGarden: null,
    hasElevator: null,
    hasSecurity: null,
    hasAirConditioning: null,
    hasPool: null,
    hasTerrace: null,
    hasBasement: null,
    petsAllowed: null,
    has360Tour: null,
    hasDiscount: null,
    hasPriceIncrease: null,
    hasOpenHouse: null,
    openHouseWeekend: null,
    openHouseThisWeek: null,
    hasAuction: null,
    auctionWithinDays: null,
    minPricePerSqm: null,
    maxPricePerSqm: null,
    maxDaysListed: null,
    minFloorNumber: null,
    maxFloorNumber: null,
    maxDistanceToCenter: null,
    maxDistanceToSea: null,
    maxDistanceToSchool: null,
    maxDistanceToHospital: null,
    amenities: [],
    saleStatus: 'available',
};

export interface SavedSearch {
    id: string;
    name: string;
    filters: Filters;
    drawnBoundsJSON: string | null;
    createdAt: number;
    lastAccessed: number;
    seenPropertyIds?: string[];
    // Alert settings
    alertsEnabled?: boolean;
    alertFrequency?: 'instant' | 'daily' | 'weekly';
    lastAlertSentAt?: string;
}

export interface ChatMessage {
    sender: 'user' | 'ai';
    text: string;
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

// --- Location/Map Data ---

export interface CountryBounds {
    name: string;
    bounds: [[number, number], [number, number]]; // [[south, west], [north, east]]
    center: [number, number]; // [lat, lng]
}

export const COUNTRY_BOUNDS: Record<string, CountryBounds> = {
    'albania': {
        name: 'Albania',
        bounds: [[39.6448, 19.2823], [42.6611, 21.0574]],
        center: [41.1533, 20.1683]
    },
    'bosnia': {
        name: 'Bosnia and Herzegovina',
        bounds: [[42.5553, 15.7287], [45.2764, 19.6237]],
        center: [43.9159, 17.6791]
    },
    'bulgaria': {
        name: 'Bulgaria',
        bounds: [[41.2353, 22.3571], [44.2167, 28.6122]],
        center: [42.7339, 25.4858]
    },
    'croatia': {
        name: 'Croatia',
        bounds: [[42.3869, 13.4932], [46.5549, 19.4277]],
        center: [45.1000, 15.2000]
    },
    'greece': {
        name: 'Greece',
        bounds: [[34.8021, 19.3736], [41.7488, 28.2336]],
        center: [39.0742, 21.8243]
    },
    'kosovo': {
        name: 'Kosovo',
        bounds: [[41.8564, 20.0142], [43.2682, 21.7895]],
        center: [42.6026, 20.9030]
    },
    'macedonia': {
        name: 'North Macedonia',
        bounds: [[40.8427, 20.4529], [42.3736, 23.0342]],
        center: [41.6086, 21.7453]
    },
    'montenegro': {
        name: 'Montenegro',
        bounds: [[41.8503, 18.4331], [43.5585, 20.3398]],
        center: [42.7087, 19.3744]
    },
    'romania': {
        name: 'Romania',
        bounds: [[43.6190, 20.2619], [48.2653, 29.7497]],
        center: [45.9432, 24.9668]
    },
    'serbia': {
        name: 'Serbia',
        bounds: [[42.2322, 18.8142], [46.1900, 23.0063]],
        center: [44.0165, 21.0059]
    },
    'turkey': {
        name: 'Turkey (European part)',
        bounds: [[40.8223, 26.0433], [42.1061, 29.4149]],
        center: [41.0082, 28.9784]
    }
};

export interface SettlementData {
  name: string;
  lat: number;
  lng: number;
}
export interface MunicipalityData {
    name: string;
    settlements: SettlementData[];
}

export interface NominatimResult {
  place_id: number;
  licence: string;
  osm_type: string;
  osm_id: number;
  boundingbox: [string, string, string, string]; // [south, north, west, east]
  lat: string;
  lon: string;
  display_name: string;
  class: string;
  type: string;
  importance: number;
  icon?: string;
  name?: string;
  address?: {
    road?: string;
    street?: string;
    suburb?: string;
    neighbourhood?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
    state?: string;
    country: string;
    country_code: string;
    postcode?: string;
  };
}

// --- App State Management ---

export interface SearchPageState {
    /** A place to show in the search box without searching for its name; read once. */
    searchBoxText?: string | null;
    mapBoundsJSON: string | null;
    drawnBoundsJSON: string | null;
    mobileView: 'map' | 'list';
    searchMode: 'manual' | 'ai';
    aiChatHistory: ChatMessage[];
    isAiChatModalOpen: boolean;
    isFiltersOpen: boolean;
    focusMapOnProperty: { lat: number; lng: number; address: string; zoom?: number } | null; // Property location to focus map on
}

export interface PendingSubscription {
    planName: string;
    planPrice: number;
    planInterval: 'month' | 'year';
    discountPercent?: number;
    modalType: 'buyer' | 'seller' | 'listing' | 'agency'; // which tab to open
}

/** An imported feed draft prefilled into the create-listing form. */
export interface ImportDraftToPublish {
    draftId: string;
    property: Property;
}

export interface AppState {
    user: any;
    onboardingComplete: boolean;
    isAuthenticating: boolean;
    isPricingModalOpen: boolean;
    isFirstLoginOffer: boolean;
    isAgencyCreationMode: boolean; // Flag to indicate agency creation flow (only show Enterprise plan)
    isSubscriptionModalOpen: boolean;
    subscriptionEmail: string | null; // Email entered in subscription form
    isAuthModalOpen: boolean;
    authModalView: AuthModalView;
    properties: Property[];
    isLoadingProperties: boolean;
    propertiesError: string | null;
    isAuthenticated: boolean;
    isLoadingUserData: boolean;
    currentUser: User | null;
    savedSearches: SavedSearch[];
    savedHomes: Property[];
    comparisonList: string[]; // array of property IDs
    conversations: Conversation[];
    activeConversationId: string | null;
    pendingProperty: Property | null;
    pendingSubscription: PendingSubscription | null;
    pendingAgencyData: any | null; // Agency form data to be created after payment
    searchPageState: SearchPageState;
    activeDiscount: { proYearly: number; proMonthly: number; enterprise: number; code?: string; validUntil?: string; } | null;
    isListingLimitWarningOpen: boolean;
    isDiscountGameOpen: boolean;
    isEnterpriseModalOpen: boolean;
    allMunicipalities: Record<string, MunicipalityData[]>;
    pendingRedirect: AppView | null; // View to redirect to after auth
    pendingEmailVerification: string | null; // Email requiring verification after signup
    // Alert dialog state
    alertDialog: {
        isOpen: boolean;
        type: 'error' | 'warning' | 'success' | 'info';
        title: string;
        message: string;
    } | null;
    // Session expired modal
    isSessionExpiredModalOpen: boolean;
}

export type AdminSection = 'dashboard' | 'ad-banners' | 'heatmap' | 'users' | 'inquiries' | 'agent-requests' | 'discounts' | 'promotions' | 'promotion-plans' | 'properties' | 'archived-listings' | 'agencies' | 'residences' | 'pricing' | 'activity' | 'settings' | 'site-settings' | 'how-it-works' | 'email-templates' | 'business-listings' | 'articles' | 'villa-approvals' | 'villa-destinations' | 'city-showcase' | 'city-photos' | 'valuation-intelligence';

export type AgencyDashboardSection = 'overview' | 'agents' | 'properties' | 'leads' | 'opportunities' | 'analytics' | 'financial' | 'profile' | 'team';

export type AppAction =
    | { type: 'AUTH_CHECK_START' }
    | { type: 'AUTH_CHECK_COMPLETE', payload: { isAuthenticated: boolean, user: User | null } }
    | { type: 'COMPLETE_ONBOARDING' }
    | { type: 'TOGGLE_PRICING_MODAL', payload: { isOpen: boolean, isOffer?: boolean, isAgencyMode?: boolean } }
    | { type: 'TOGGLE_SUBSCRIPTION_MODAL', payload: { isOpen: boolean, email?: string } }
    | { type: 'TOGGLE_ENTERPRISE_MODAL', payload: boolean }
    | { type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: boolean, view?: AuthModalView } }
    | { type: 'SET_AUTH_MODAL_VIEW', payload: AuthModalView }
    | { type: 'PROPERTIES_LOADING' }
    | { type: 'PROPERTIES_SUCCESS', payload: Property[] }
    | { type: 'PROPERTIES_ERROR', payload: string }
    | { type: 'USER_DATA_LOADING' }
    | { type: 'USER_DATA_SUCCESS', payload: { savedHomes: Property[], savedSearches: SavedSearch[], conversations: Conversation[] } }
    | { type: 'ADD_SAVED_SEARCH', payload: SavedSearch }
    | { type: 'UPDATE_SAVED_SEARCH', payload: SavedSearch }
    | { type: 'REMOVE_SAVED_SEARCH', payload: string }
    | { type: 'TOGGLE_SAVED_HOME', payload: Property }
    | { type: 'ADD_TO_COMPARISON', payload: string }
    | { type: 'REMOVE_FROM_COMPARISON', payload: string }
    | { type: 'CLEAR_COMPARISON' }
    | { type: 'SET_AUTH_STATE', payload: { isAuthenticated: boolean, user: User | null } }
    | { type: 'ADD_PROPERTY', payload: Property }
    | { type: 'UPDATE_PROPERTY', payload: Property }
    | { type: 'RENEW_PROPERTY', payload: string }
    | { type: 'MARK_PROPERTY_SOLD', payload: string }
    | { type: 'MARK_PROPERTY_RENTED', payload: { id: string; rentedAt?: number; rentedUntil?: number } }
    | { type: 'MARK_PROPERTY_AVAILABLE', payload: string }
    | { type: 'DELETE_PROPERTY', payload: string }
    | { type: 'UPDATE_USER', payload: Partial<User> }
    | { type: 'CREATE_CONVERSATION', payload: Conversation }
    | { type: 'DELETE_CONVERSATION', payload: string }
    | { type: 'SET_ACTIVE_CONVERSATION', payload: string | null }
    | { type: 'ADD_MESSAGE', payload: { conversationId: string, message: Message } }
    | { type: 'CREATE_OR_ADD_MESSAGE', payload: { propertyId: string, message: Message } }
    | { type: 'MARK_CONVERSATION_AS_READ', payload: string }
    | { type: 'INCREMENT_CONVERSATION_UNREAD', payload: { conversationId: string; forUserId: string } }
    | { type: 'SET_PENDING_PROPERTY', payload: Property | null }
    | { type: 'SET_PENDING_SUBSCRIPTION', payload: PendingSubscription | null }
    | { type: 'SET_PENDING_AGENCY_DATA', payload: any | null }
    | { type: 'UPDATE_SEARCH_PAGE_STATE', payload: Partial<SearchPageState> }
    | { type: 'SET_ACTIVE_DISCOUNT', payload: { proYearly: number; proMonthly: number; enterprise: number; code?: string; validUntil?: string; } | null }
    | { type: 'TOGGLE_LISTING_LIMIT_WARNING', payload: boolean }
    | { type: 'TOGGLE_DISCOUNT_GAME', payload: boolean }
    | { type: 'UPDATE_SAVED_SEARCH_ACCESS_TIME', payload: { searchId: string; seenPropertyIds?: string[] } }
    | { type: 'SET_PENDING_REDIRECT', payload: AppView | null }
    | { type: 'SET_PENDING_EMAIL_VERIFICATION', payload: string | null }
    | { type: 'SHOW_ALERT', payload: { type: 'error' | 'warning' | 'success' | 'info'; title: string; message: string } }
    | { type: 'HIDE_ALERT' }
    | { type: 'CLEAR_ALL_SAVED_SEARCHES' }
    | { type: 'SET_CURRENT_USER', payload: User }
    | { type: 'SESSION_EXPIRED' }
    | { type: 'HIDE_SESSION_EXPIRED_MODAL' };