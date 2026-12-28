import { publicLights, type SceneLightImage } from '../domain/sceneLights';

const image = (light: SceneLightImage['light'], width = 1600, height = 900): SceneLightImage => ({ light, url: `https://cdn/${light}.jpg`, publicId: 'secret', width, height });

describe('publicLights', () => {
  it('leaves a view with one picture as it was', () => {
    expect(publicLights({ imageWidth: 1600, imageHeight: 900 })).toEqual({});
  });

  it('gives the other times of day in day order, without storage keys', () => {
    expect(publicLights({ imageWidth: 1600, imageHeight: 900, lightImages: [image('night'), image('golden')] })).toEqual({
      light: 'day',
      lights: [
        { light: 'golden', imageUrl: 'https://cdn/golden.jpg' },
        { light: 'night', imageUrl: 'https://cdn/night.jpg' },
      ],
    });
  });

  it('drops a picture whose shape no longer matches the main one, and one of the same light', () => {
    expect(publicLights({ imageWidth: 1600, imageHeight: 900, light: 'night', lightImages: [image('day', 1000, 1000), image('night')] })).toEqual({});
    // The same shot at another resolution still fits.
    expect(publicLights({ imageWidth: 1600, imageHeight: 900, lightImages: [image('night', 800, 450)] })).toMatchObject({ lights: [{ light: 'night' }] });
  });
});
