import type { Directory } from '../domain/directoryPlaces';

export const directoryPlaceKeys = {
  all: ['directory-places'] as const,
  of: (directory: Directory) => [...directoryPlaceKeys.all, directory] as const,
};
