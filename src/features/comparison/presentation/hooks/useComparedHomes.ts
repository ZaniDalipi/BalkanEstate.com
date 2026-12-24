import { create } from 'zustand';
import { addCompared, removeCompared } from '../../domain/comparedList';

interface ComparedState {
  /** The compared listing ids (kept for this visit only, as before). */
  ids: string[];
  add: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
}

const useComparedStore = create<ComparedState>()((set) => ({
  ids: [],
  add: (id) => set((s) => ({ ids: addCompared(s.ids, id) })),
  remove: (id) => set((s) => ({ ids: removeCompared(s.ids, id) })),
  clear: () => set({ ids: [] }),
}));

/** The compared listing ids. */
export const useComparedIds = (): string[] => useComparedStore((s) => s.ids);

/** Whether one listing is compared (re-renders only when that answer changes). */
export const useIsCompared = (id: string | undefined): boolean =>
  useComparedStore((s) => !!id && s.ids.includes(id));

export const compareActions = {
  add: (id: string) => useComparedStore.getState().add(id),
  remove: (id: string) => useComparedStore.getState().remove(id),
  clear: () => useComparedStore.getState().clear(),
} as const;

/** Add, remove and clear: one stable object, safe in effect and callback deps. */
export const useCompareActions = () => compareActions;

/** The ids now, outside React (e.g. in a click handler that must not re-render). */
export const comparedIdsNow = (): string[] => useComparedStore.getState().ids;
