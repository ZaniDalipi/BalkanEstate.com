/** Which map proxy services (OWM weather tiles, FIRMS fires) the backend has keys for. */
import { apiRequest } from '@/src/infrastructure/api';

export interface MapServices {
  owm: boolean;
  firms: boolean;
}

export const NO_MAP_SERVICES: MapServices = { owm: false, firms: false };

/** The available services; none when the backend can't be asked. */
export const fetchMapServices = (): Promise<MapServices> =>
  apiRequest<MapServices>('/map/available').catch(() => NO_MAP_SERVICES);
