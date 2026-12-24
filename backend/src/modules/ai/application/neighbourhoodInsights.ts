import { neighbourhoodPrompt, type NeighbourhoodPlace } from '../domain/neighbourhoodPrompt';
import { askForText } from '../infrastructure/claudeClient';

/** A short report in markdown on what is near a home. */
export const writeNeighbourhoodInsights = (place: NeighbourhoodPlace, language: string): Promise<string> =>
  askForText({ feature: 'neighbourhood insights', content: neighbourhoodPrompt(place, language) });
