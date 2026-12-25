import { describe, expect, it } from 'vitest';
import { climateLegends, temperatureIntensity, windArrowSize, windColor } from '@/src/features/map/domain/climateOverlays';

describe('climateOverlays', () => {
  it('legends: the sources follow the optional services; the translated label is used', () => {
    const plain = climateLegends({ owm: false, firms: false }, 'Sehr hoch');
    expect([plain.fire.source, plain.wind.source, plain.heat.source]).toEqual(['EFFIS Copernicus FWI', 'Open-Meteo', 'Open-Meteo']);
    expect(plain.fire.legendColors[3]).toEqual({ color: '#ff0000', label: 'Sehr hoch' });
    const full = climateLegends({ owm: true, firms: true }, 'x');
    expect([full.fire.source, full.wind.source, full.heat.source]).toEqual(['NASA FIRMS', 'OpenWeatherMap', 'OpenWeatherMap']);
  });

  it('temperature as intensity, clamped', () => {
    expect([-30, -20, 45, 60].map(temperatureIntensity)).toEqual([0, 0, 1, 1]);
    expect(temperatureIntensity(12)).toBeCloseTo(32 / 65);
  });

  it('wind colour by speed band, arrow size within 14–28', () => {
    expect([4.9, 5, 15, 30, 50].map(windColor)).toEqual(['#b3e0ff', '#66c2ff', '#3399ff', '#0066cc', '#003366']);
    expect([0, 20, 100].map(windArrowSize)).toEqual([14, 19, 28]);
  });
});
