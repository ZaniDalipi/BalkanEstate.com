import type L from 'leaflet';
import type { CadastreLayerConfig } from '@/src/shared/map/cadastreLayers';
import type { CadastreFeature } from '../../../domain/cadastreParcel';
import { wmsFeatureInfoParams } from '../../../domain/cadastreRequests';
import { fetchWmsFeatureInfo } from '../../../data/cadastreApi';
import { viewEdges } from './viewEdges';

/** The parcel under a click on the WMS tiles (GetFeatureInfo), or undefined when there is none. */
export async function lookupWmsParcel(map: L.Map, layer: CadastreLayerConfig, latlng: L.LatLng): Promise<CadastreFeature | undefined> {
  const params = wmsFeatureInfoParams(layer, map.latLngToContainerPoint(latlng), map.getSize(), viewEdges(map));
  const data = await fetchWmsFeatureInfo(layer.wmsUrl, params);
  return data.features && data.features.length > 0 ? data.features[0] : undefined;
}
