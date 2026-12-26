/** The countries and cities the agency and agent directories can be narrowed to. */

import type { Request, Response } from 'express';
import { apiLogger } from '../../../utils/logger';
import { agencyPlaceChoices, agentPlaceChoices } from '../application/directoryPlaces';
import type { PlaceChoice } from '../domain/placeChoices';

const answer = (choices: () => Promise<PlaceChoice[]>) => async (_req: Request, res: Response): Promise<void> => {
  try {
    res.json({ countries: await choices() });
  } catch (error) {
    apiLogger.error('Directory places error:', error);
    res.status(500).json({ message: 'Error fetching places' });
  }
};

// @route GET /api/agencies/places (public)
export const getAgencyPlaces = answer(agencyPlaceChoices);
// @route GET /api/agents/places (public)
export const getAgentPlaces = answer(agentPlaceChoices);
