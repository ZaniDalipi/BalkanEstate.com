import type { AppAction, AppState } from '../../../shared/types/models';

/**
 * One part of the app-wide reducer: the next state for the actions it owns,
 * `null` for any other action (so the next part gets a turn).
 */
export type SliceReducer = (state: AppState, action: AppAction) => AppState | null;
