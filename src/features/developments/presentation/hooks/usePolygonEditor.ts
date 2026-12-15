/**
 * The owner-side polygon editor's state, around the pure reducer in
 * `domain/polygonEditor` (undo/redo history, gestures, issues). The domain's
 * types and helpers are re-exported here for the editor's components.
 */
import { useCallback, useMemo, useReducer, useRef } from 'react';
import type { Hotspot } from '../../domain/types';
import { collectIssues, initialEditorState, newHotspotId, polygonEditorReducer } from '../../domain/polygonEditor';

export * from '../../domain/polygonEditor';

export function usePolygonEditor(initial: Hotspot[] = [], genId: () => string = newHotspotId) {
  const [state, dispatch] = useReducer(polygonEditorReducer, initial, initialEditorState);
  const genRef = useRef(genId);
  genRef.current = genId;

  const issues = useMemo(() => collectIssues(state.hotspots), [state.hotspots]);
  const nextId = useCallback(() => genRef.current(), []);

  return {
    state,
    dispatch,
    issues,
    issueCount: Object.keys(issues).length,
    canUndo: state.past.length > 0 && !state.gestureBase,
    canRedo: state.future.length > 0 && !state.gestureBase,
    nextId,
  };
}

export type PolygonEditor = ReturnType<typeof usePolygonEditor>;
