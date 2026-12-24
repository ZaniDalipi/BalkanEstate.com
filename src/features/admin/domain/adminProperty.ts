/** A listing as the admin property table shows and edits it. */
export interface PropertyImage {
  url: string;
  publicId?: string;
  tag?: string;
}

export interface Property {
  _id: string;
  title: string;
  price: number;
  priceType: string;
  status: 'active' | 'pending' | 'sold';
  address: string;
  city: string;
  country: string;
  propertyType: string;
  lat?: number;
  lng?: number;
  beds?: number;
  bedrooms?: number;
  baths?: number;
  bathrooms?: number;
  sqft?: number;
  area?: number;
  livingRooms?: number;
  yearBuilt?: number;
  constructionStatus?: string;
  expectedCompletionYear?: number | null;
  parking?: number;
  description?: string;
  isPromoted?: boolean;
  /** Set while promoted ("standard" when promoted from the admin table). */
  promotionTier?: string;
  views?: number;
  imageUrl?: string;
  images?: PropertyImage[];
  sellerId: {
    _id: string;
    name: string;
    email: string;
    role: string;
    avatarUrl?: string;
    /** Their generated character, shown when there is no uploaded photo. */
    avatarOptions?: string;
    gender?: 'male' | 'female' | 'other';
  };
  createdAt: string;
  updatedAt: string;
}

export interface PropertyEditForm {
  title: string;
  price: number;
  status: 'active' | 'pending' | 'sold';
  address: string;
  city: string;
  country: string;
  beds: number;
  baths: number;
  livingRooms: number;
  sqft: number;
  yearBuilt: number;
  parking: number;
  propertyType: string;
  description: string;
  isPromoted: boolean;
  /** Map pin — drives the listing page map and the search map. */
  lat: number;
  lng: number;
}
