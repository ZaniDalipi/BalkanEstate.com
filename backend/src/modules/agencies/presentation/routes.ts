import express from 'express';
import { protect } from '../../../middleware/auth';
import { getMyPlan, getTeam, postGiveCode, putKeepListings } from './planController';

/** `/api/my-plan`: what the signed-in person has now. */
export const myPlanRouter = express.Router();
myPlanRouter.get('/', protect, getMyPlan);
myPlanRouter.put('/keep-listings', protect, putKeepListings);

/** Part of `/api/agencies`: the team as the people who run the agency see it. */
export const agencyTeamRouter = express.Router();
agencyTeamRouter.get('/:id/team', protect, getTeam);
agencyTeamRouter.post('/:id/agents/:agentId/code', protect, postGiveCode);
