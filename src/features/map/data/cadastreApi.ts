/**
 * Cadastre parcels from the national WFS/WMS servers. These are third-party
 * government servers, not our API, so the requests use plain fetch.
 */
import { featuresFromGml, type CadastreFeature } from '../domain/cadastreParcel';

export interface CadastreFeatureCollection {
  type?: string;
  features?: CadastreFeature[];
}

/** Parcels inside a box, as GeoJSON, from a WFS server. */
export async function fetchWfsParcels(wfsUrl: string, params: URLSearchParams): Promise<CadastreFeatureCollection> {
  // eslint-disable-next-line no-restricted-syntax -- third-party (national cadastre WFS), not our API
  const response = await fetch(`${wfsUrl}?${params}`, {
    headers: {
      'Accept': 'application/json, application/geo+json, */*',
    },
  });
  if (!response.ok) throw new Error(`WFS request failed: ${response.status}`);
  return (await response.json()) as CadastreFeatureCollection;
}

/** The parcel under a point, as JSON, straight from a WMS server. */
export async function fetchWmsFeatureInfo(wmsUrl: string, params: URLSearchParams): Promise<CadastreFeatureCollection> {
  // eslint-disable-next-line no-restricted-syntax -- third-party (national cadastre WMS), not our API
  const response = await fetch(`${wmsUrl}?${params}`);
  if (!response.ok) throw new Error('GetFeatureInfo failed');
  return (await response.json()) as CadastreFeatureCollection;
}

/**
 * The parcel under a point through the same-origin cadastre proxy (the
 * government servers send no CORS headers). The proxy passes the server's
 * answer through, which may be JSON or GML text.
 */
export async function fetchFeatureInfoViaProxy(wmsRequestUrl: string): Promise<CadastreFeature[]> {
  const proxyUrl = `/api/cadastre/feature-info?url=${encodeURIComponent(wmsRequestUrl)}`;
  // eslint-disable-next-line no-restricted-syntax -- same-origin proxy of a third-party server; the answer may be GML text, not JSON
  const response = await fetch(proxyUrl);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('json')) {
    const data = (await response.json()) as CadastreFeatureCollection;
    return data.features || [];
  }
  return featuresFromGml(await response.text());
}
