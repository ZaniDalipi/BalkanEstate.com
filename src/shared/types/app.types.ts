// Application state types

import { User } from './user.types';
import { Property, Filters } from './property.types';
import { Conversation, Message } from './conversation.types';
import { SavedSearch } from './saved.types';
import { MunicipalityData } from './location.types';
import { Agency } from './agency.types';

export type AppView =
  | 'search'
  | 'explore-cities'
  | 'city-dashboard'
  | 'saved-searches'
  | 'saved-properties'
  | 'inbox'
  | 'account'
  | 'create-listing'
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
  | 'blog'
  | 'market'
  | 'not-found';

export type AuthModalView =
  | 'login'
  | 'signup'
  | 'forgotPassword'
  | 'forgotPasswordSuccess'
  | 'phoneCode'
  | 'phoneDetails';

export interface SearchPageState {
  /** A place to show in the search box without searching for its name; read once. */
  searchBoxText?: string | null;
  mapBoundsJSON: string | null;
  mobileView: 'map' | 'list';
  isFiltersOpen: boolean;
  focusMapOnProperty: { lat: number; lng: number; address: string; zoom?: number } | null;
}

export interface PendingSubscription {
  planName: string;
  planPrice: number;
  planInterval: 'month' | 'year';
  discountPercent?: number;
  modalType: 'buyer' | 'seller';
}

