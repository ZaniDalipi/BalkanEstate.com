import { describe, expect, it } from 'vitest';
import { wfsParcelParams, wmsFeatureInfoParams } from '../domain/cadastreRequests';

const view = { south: 41.3, west: 19.8, north: 41.4, east: 19.9 };

describe('cadastre requests', () => {
  it('asks the WFS for 100 parcels in view, lat,lon order, both type name spellings', () => {
    expect(Object.fromEntries(wfsParcelParams('CP.CadastralParcel', view))).toEqual({
      service: 'WFS',
      version: '2.0.0',
      request: 'GetFeature',
      typeNames: 'CP.CadastralParcel',
      outputFormat: 'application/json',
      srsName: 'EPSG:4326',
      bbox: '41.3,19.8,41.4,19.9,EPSG:4326',
      count: '100',
      typeName: 'CP.CadastralParcel',
    });
  });

  it('asks the WMS for the one feature under the clicked pixel', () => {
    const params = wmsFeatureInfoParams({ layers: 'parcels' }, { x: 10.4, y: 20.6 }, { x: 800, y: 600 }, view);
    expect(params.toString()).toBe(
      'service=WMS&version=1.3.0&request=GetFeatureInfo&layers=parcels&query_layers=parcels&info_format=application%2Fjson'
      + '&feature_count=1&i=10&j=21&width=800&height=600&crs=EPSG%3A4326&bbox=41.3%2C19.8%2C41.4%2C19.9',
    );
    expect(wmsFeatureInfoParams({ layers: 'p', version: '1.1.1' }, { x: 0, y: 0 }, { x: 1, y: 1 }, view).get('version')).toBe('1.1.1');
  });
});
