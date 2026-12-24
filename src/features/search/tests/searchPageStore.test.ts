import { beforeEach, describe, expect, it } from 'vitest';
import {
  initialSearchPageState, resetSearchPageState, searchPageStateNow, updateSearchPageState,
} from '@/src/features/search';

beforeEach(() => resetSearchPageState());

describe('the search page view state', () => {
  it('starts from the documented defaults', () => {
    expect(searchPageStateNow()).toMatchObject({
      mapBoundsJSON: null, mobileView: 'map', searchMode: 'manual', isAiChatModalOpen: false, isFiltersOpen: false, focusMapOnProperty: null,
    });
    expect(searchPageStateNow().aiChatHistory).toEqual(initialSearchPageState.aiChatHistory);
  });

  it('merges a change, keeping the rest', () => {
    updateSearchPageState({ isFiltersOpen: true });
    expect(searchPageStateNow()).toMatchObject({ isFiltersOpen: true, mobileView: 'map', searchMode: 'manual' });
    updateSearchPageState({ focusMapOnProperty: { lat: 1, lng: 2, zoom: 12, address: 'X' } });
    expect(searchPageStateNow()).toMatchObject({ isFiltersOpen: true, focusMapOnProperty: { lat: 1, lng: 2 } });
  });

  it('goes back to the defaults', () => {
    updateSearchPageState({ mobileView: 'list' });
    resetSearchPageState();
    expect(searchPageStateNow()).toEqual(initialSearchPageState);
  });
});
