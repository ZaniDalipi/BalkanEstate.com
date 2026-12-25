/** The fields a stacked card reads from a listing. */
export interface PropertyCardData {
    id: string;
    title?: string;
    address: string;
    city: string;
    country: string;
    price: number;
    currency?: string;
    // Optional for the same reason the chips read them with `?? 0`: a garage or
    // a plot carries no bedroom count at all.
    beds?: number;
    baths?: number;
    sqft: number;
    livingRooms?: number;
    parking?: number;
    offices?: number;
    openPlanArea?: number;
    parkingType?: string;
    yearBuilt?: number;
    propertyType?: string;
    constructionStatus?: string;
    expectedCompletionYear?: number | null;
    description?: string;
    listingType?: 'sale' | 'rent';
    isNegotiable?: boolean;
    imageUrl: string;
    isPromoted?: boolean;
    promotionTier?: string;
    hasDiscount?: boolean;
    originalPrice?: number;
    createdAt?: number;
}

export interface StackedPropertyCardProps {
    property: PropertyCardData;
    index: number;
    totalCards: number;
    color: string;
    onClick: () => void;
}
