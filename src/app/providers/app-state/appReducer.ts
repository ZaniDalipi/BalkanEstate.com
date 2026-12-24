import type { AppAction, AppState } from '../../../shared/types/models';
import type { SliceReducer } from './sliceReducer';
import { sessionReducer } from './sessionReducer';
import { dialogsReducer } from './dialogsReducer';
import { listingsReducer } from './listingsReducer';
import { comparisonReducer } from './comparisonReducer';
import { conversationsReducer } from './conversationsReducer';
import { searchPageReducer } from './searchPageReducer';

const SLICES: readonly SliceReducer[] = [
  sessionReducer, dialogsReducer, listingsReducer, comparisonReducer, conversationsReducer, searchPageReducer,
];

/** The app-wide reducer: the first part that owns the action decides; unknown actions change nothing. */
export const appReducer = (state: AppState, action: AppAction): AppState => {
  for (const slice of SLICES) {
    const next = slice(state, action);
    if (next !== null) return next;
  }
  return state;
};
