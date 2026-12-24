import type { SliceReducer } from './sliceReducer';

/** The search page's view state (map/list, AI chat, filters sheet). */
export const searchPageReducer: SliceReducer = (state, action) => {
  switch (action.type) {
    case 'UPDATE_SEARCH_PAGE_STATE':
      return { ...state, searchPageState: { ...state.searchPageState, ...action.payload } };
    default:
      return null;
  }
};
