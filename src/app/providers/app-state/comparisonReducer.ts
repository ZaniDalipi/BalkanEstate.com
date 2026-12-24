import type { SliceReducer } from './sliceReducer';

/** At most this many listings are compared side by side. */
export const MAX_COMPARED = 5;

/** The listings picked for comparison (ids, in the order they were added). */
export const comparisonReducer: SliceReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_TO_COMPARISON':
      if (state.comparisonList.length < MAX_COMPARED && !state.comparisonList.includes(action.payload)) {
        return { ...state, comparisonList: [...state.comparisonList, action.payload] };
      }
      return state;
    case 'REMOVE_FROM_COMPARISON':
      return { ...state, comparisonList: state.comparisonList.filter((id) => id !== action.payload) };
    case 'CLEAR_COMPARISON':
      return { ...state, comparisonList: [] };
    default:
      return null;
  }
};
