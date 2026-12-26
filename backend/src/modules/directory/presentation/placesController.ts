/** The countries and cities the agency and agent directories can be narrowed to. */

import { handle } from '../../../shared/http';
import { agencyPlaceChoices, agentPlaceChoices } from '../application/directoryPlaces';

// @route GET /api/agencies/places (public)
export const getAgencyPlaces = handle(async (_req, res) => {
  res.json({ countries: await agencyPlaceChoices() });
}, 'Failed to load the places with agencies');

// @route GET /api/agents/places (public)
export const getAgentPlaces = handle(async (_req, res) => {
  res.json({ countries: await agentPlaceChoices() });
}, 'Failed to load the places with agents');
