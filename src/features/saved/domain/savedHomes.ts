import type { Property } from '@/src/shared/types';

/** Whether the home with this id is in the saved list. */
export const isSavedHome = (homes: readonly Property[] | undefined, id: string | undefined): boolean =>
  !!id && !!homes?.some(p => p.id === id);

/** The list with the home removed if it was saved, or added in front if it was not. */
export const toggledHomes = (homes: readonly Property[], property: Property): Property[] =>
  isSavedHome(homes, property.id)
    ? homes.filter(p => p.id !== property.id)
    : [property, ...homes];
