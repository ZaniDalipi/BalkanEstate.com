import { apiRequest } from '@/src/shared/api';
import type { Directory, PlaceChoice } from '../domain/directoryPlaces';

/** The countries and cities that have agencies, or agents. */
export async function getDirectoryPlaces(directory: Directory, signal?: AbortSignal): Promise<PlaceChoice[]> {
  const { countries } = await apiRequest<{ countries?: PlaceChoice[] }>(`/${directory}/places`, { signal });
  return countries ?? [];
}
