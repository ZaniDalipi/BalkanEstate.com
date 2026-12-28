import { WHOLE_SITE } from '../../../models/ClaudeSpend';
import { CITY_FIGURES_SCHEMA, readCityFigures, type CityFigures, type CityRef } from '../domain/cityFigures';
import { askForJson } from '../infrastructure/claudeClient';

/** Market figures for the asked cities, estimated by the model; a job of our own, so the site pays. */
export const estimateCityFigures = async (prompt: string, asked: CityRef[]): Promise<CityFigures[]> => {
  const { cities } = await askForJson<{ cities: unknown }>({ feature: 'city figures', account: WHOLE_SITE, content: prompt }, CITY_FIGURES_SCHEMA);
  return readCityFigures(cities, asked);
};
