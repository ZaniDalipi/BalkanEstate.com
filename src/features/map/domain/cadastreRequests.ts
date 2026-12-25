/**
 * The two requests the selectable cadastre layer sends: the parcels in view
 * (WFS GetFeature, INSPIRE flavour) and the parcel under a click (WMS
 * GetFeatureInfo). Pure: plain numbers in, query parameters out.
 */

/** A map view's edges in degrees. */
export interface ViewEdges {
  south: number;
  west: number;
  north: number;
  east: number;
}

/** The WFS query for up to 100 parcels of `layers` inside `view`, as GeoJSON in EPSG:4326. */
export function wfsParcelParams(layers: string, view: ViewEdges): URLSearchParams {
  // INSPIRE WFS uses lat,lon order for EPSG:4326
  const bbox = `${view.south},${view.west},${view.north},${view.east},EPSG:4326`;

  // Try different WFS parameter combinations for INSPIRE compatibility
  const wfsParams = new URLSearchParams({
    service: 'WFS',
    version: '2.0.0',
    request: 'GetFeature',
    typeNames: layers, // INSPIRE uses typeNames (plural)
    outputFormat: 'application/json',
    srsName: 'EPSG:4326',
    bbox: bbox,
    count: '100', // INSPIRE uses count instead of maxFeatures
  });

  // Also add typeName for backwards compatibility
  wfsParams.append('typeName', layers);
  return wfsParams;
}

/**
 * The WMS GetFeatureInfo query for the one feature at pixel `point` of a map
 * `size` px large showing `view`, as JSON.
 */
export function wmsFeatureInfoParams(
  layer: { layers: string; version?: string },
  point: { x: number; y: number },
  size: { x: number; y: number },
  view: ViewEdges,
): URLSearchParams {
  return new URLSearchParams({
    service: 'WMS',
    version: layer.version || '1.3.0',
    request: 'GetFeatureInfo',
    layers: layer.layers,
    query_layers: layer.layers,
    info_format: 'application/json',
    feature_count: '1',
    i: Math.round(point.x).toString(),
    j: Math.round(point.y).toString(),
    width: size.x.toString(),
    height: size.y.toString(),
    crs: 'EPSG:4326',
    bbox: `${view.south},${view.west},${view.north},${view.east}`,
  });
}
