import { DISTANCES_SCHEMA, distancesPrompt, type DistanceEstimate } from '../domain/distances';
import type { NeighbourhoodPlace } from '../domain/neighbourhoodPrompt';
import { askForJson } from '../infrastructure/claudeClient';

/** Rough distances from a home to the centre, sea, school and hospital. */
export const estimateDistances = (place: NeighbourhoodPlace, account: string): Promise<DistanceEstimate> =>
  askForJson<DistanceEstimate>({ feature: 'distance estimate', account, content: distancesPrompt(place) }, DISTANCES_SCHEMA);
