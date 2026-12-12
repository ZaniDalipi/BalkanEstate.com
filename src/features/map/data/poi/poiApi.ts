import { apiRequest } from '@/src/infrastructure/api';
import { parsePoiResponse } from '../../domain/poi/parsePoiResponse';
import type { Poi } from '../../domain/poi/poiTypes';

/** The places in one zoom-14 map tile. Throws when the server cannot answer, so the caller can say so. */
export const fetchPoiTile = async (x: number, y: number): Promise<Poi[]> =>
  parsePoiResponse(await apiRequest<unknown>(`/pois/tile/${x}/${y}`));
