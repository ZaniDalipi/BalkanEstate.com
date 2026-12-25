// Application state types

import { User } from './user.types';
import { Property, Filters } from './property.types';
import { Conversation, Message } from './conversation.types';
import { SavedSearch } from './saved.types';
import { MunicipalityData } from './location.types';
import { Agency } from './agency.types';

export type AppView =
  | 'home'
  | 'search'
  | 'explore-cities'
  | 'city-dashboard'
  | 'saved-searches'
  | 'saved-properties'
  | 'inbox'
  | 'account'
  | 'create-listing'
  | 'create-rental'
  | 'rentals'
  | 'villas'
  | 'my-listings'
  | 'agents'
  | 'agencies'
  | 'agentProfile'
  | 'agencyDetail'
  | 'admin'
  | 'agency-dashboard'
  | 'analytics'
  | 'reset-password'
  | 'verify-email'
  | 'valuation'
  | 'mortgage-calculator'
  | 'pricing'
  | 'how-it-works'
  | 'privacy'
  | 'terms'
  | 'cookies'
  | 'refund'
  | 'contact'
  | 'createAgency'
  | 'createAgencyPayment'
  | 'createAgencyConfirm'
  | 'guides'
  | 'about'
  | 'business-directory'
  | 'blog'
  | 'developments'
  | 'development-dashboard'
  | 'market'
  | 'not-found';

export type AuthModalView =
  | 'login'
  | 'signup'
  | 'forgotPassword'
  | 'forgotPasswordSuccess'
  | 'phoneCode'
  | 'phoneDetails';

export interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
}

// One definition, shared with the root types: see `AiSearchQuery` there.
export type { AiSearchQuery } from './models';

export interface SearchPageState {
  /** A place to show in the search box without searching for its name; read once. */
  searchBoxText?: string | null;
  mapBoundsJSON: string | null;
  mobileView: 'map' | 'list';
  searchMode: 'manual' | 'ai';
  aiChatHistory: ChatMessage[];
  isAiChatModalOpen: boolean;
  isFiltersOpen: boolean;
  focusMapOnProperty: { lat: number; lng: number; address: string; zoom?: number } | null;
}

export interface PendingSubscription {
  planName: string;
  planPrice: number;
  planInterval: 'month' | 'year';
  discountPercent?: number;
  /** Which tab of the plans window to open. */
  modalType: 'buyer' | 'seller' | 'listing' | 'agency';
}

export interface ActiveDiscount {
  proYearly: number;
  proMonthly: number;
  enterprise: number;
  /** Single-use discount code won in the listing-limit game; applied at checkout */
  code?: string;
  /** ISO date after which the code stops working */
  validUntil?: string;
}
