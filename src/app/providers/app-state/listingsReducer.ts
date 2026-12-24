import type { Property } from '../../../shared/types/models';
import type { SliceReducer } from './sliceReducer';

const mapOne = (list: Property[], id: string, change: (p: Property) => Property) =>
  list.map((p) => (p.id === id ? change(p) : p));

/** The loaded listings and the owner's changes to them. */
export const listingsReducer: SliceReducer = (state, action) => {
  switch (action.type) {
    case 'PROPERTIES_LOADING':
      return { ...state, isLoadingProperties: true, propertiesError: null };
    case 'PROPERTIES_SUCCESS':
      return { ...state, isLoadingProperties: false, properties: action.payload };
    case 'PROPERTIES_ERROR':
      return { ...state, isLoadingProperties: false, propertiesError: action.payload };
    case 'ADD_PROPERTY':
      // First in the list, so the new listing is visible.
      return { ...state, properties: [action.payload, ...state.properties] };
    case 'UPDATE_PROPERTY':
      return { ...state, properties: mapOne(state.properties, action.payload.id, () => action.payload) };
    case 'RENEW_PROPERTY':
      return { ...state, properties: mapOne(state.properties, action.payload, (p) => ({ ...p, lastRenewed: Date.now() })) };
    case 'MARK_PROPERTY_SOLD':
      return { ...state, properties: mapOne(state.properties, action.payload, (p) => ({ ...p, status: 'sold' })) };
    case 'MARK_PROPERTY_RENTED': {
      const { id, rentedAt, rentedUntil } = action.payload;
      return { ...state, properties: mapOne(state.properties, id, (p) => ({ ...p, status: 'rented', rentedAt, rentedUntil })) };
    }
    case 'MARK_PROPERTY_AVAILABLE':
      return { ...state, properties: mapOne(state.properties, action.payload, (p) => ({ ...p, status: 'active', rentedAt: undefined, rentedUntil: undefined })) };
    case 'DELETE_PROPERTY':
      return { ...state, properties: state.properties.filter((p) => p.id !== action.payload) };
    default:
      return null;
  }
};
