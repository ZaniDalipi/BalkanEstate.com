import type { SearchPageState } from '@/src/shared/types/app.types';

/** How the search page opens: on the map, manual search, the AI greeting ready. Pure. */
export const initialSearchPageState: SearchPageState = {
  mapBoundsJSON: null,
  // Phones and tablets open on the map (e.g. coming from the sidebar); List is a tap away.
  mobileView: 'map',
  searchMode: 'manual',
  aiChatHistory: [{ sender: 'ai', text: "Hello! Welcome to Balkan Estate. How can I help you find a property today?" }],
  isAiChatModalOpen: false,
  isFiltersOpen: false,
  focusMapOnProperty: null,
};
