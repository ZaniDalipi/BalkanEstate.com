import type { AiSearchQuery, ChatMessage, Filters, Property } from '@/src/shared/types/models';
import type { OutOfAreaKind } from '../../../domain/outOfArea';
import type { Suggestion } from '../../../domain/suggestion';

/** Sets one filter of the form. */
export type OnFilterChange = <K extends keyof Filters>(name: K, value: Filters[K]) => void;

export interface PropertyListProps {
  properties: Property[];
  filters: Filters;
  onFilterChange: OnFilterChange;
  onSearchClick: () => void;
  onResetFilters: () => void;
  onSortChange: (value: string) => void;
  onSaveSearch: () => void;
  isSaving: boolean;
  isMobile: boolean;
  showFilters: boolean;
  showList: boolean;
  searchMode: 'manual' | 'ai';
  onSearchModeChange: (mode: 'manual' | 'ai') => void;
  onApplyAiFilters: (query: AiSearchQuery) => void;
  isAreaDrawn: boolean;
  aiChatHistory: ChatMessage[];
  onAiChatHistoryChange: (history: ChatMessage[]) => void;
  onDrawStart: () => void;
  isDrawing: boolean;
  isSearchingLocation: boolean;
  /** Where the listings are, when nothing was in view and the nearest are shown. */
  fallbackLocation?: string | null;
  /** True when the typed text matched nothing and the map view is answering. */
  isTextRelaxed?: boolean;
  /** Every match the list stands for; more than `properties` when the area is crowded. */
  matchCount?: number;
  /** Set when nothing was in the searched area: which rule chose the listings from elsewhere. */
  outOfArea?: OutOfAreaKind | null;
  /** True when the typed text matched no listing at all. */
  isQueryUnmatched?: boolean;
  onPropertyHover?: (propertyId: string | null) => void;
  /** A row picked in the search box — a place, a listing, or the query itself. */
  onSelectSuggestion?: (suggestion: Suggestion) => void;
  // Passed from parent to avoid subscribing to full AppContext
  // (prevents re-render cascade when savedHomes changes)
  isLoadingProperties?: boolean;
  isAuthenticated?: boolean;
  onOpenAuthModal?: () => void;
  /** Cards to page in at first: a list brought back after being released keeps its depth. */
  initialVisibleCount?: number;
  /** Told how many cards are paged in, so a released list can come back as deep. */
  onVisibleCountChange?: (count: number) => void;
}
