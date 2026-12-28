import type { Request, Response } from 'express';
import Agency from '../../../models/Agency';
import User from '../../../models/User';
import { AppError, handle } from '../../../shared/http';
import { encodeId } from '../../../utils/idObfuscation';
import { agencyRoleOf, isManager } from '../../agencyAccess';
import { chooseListingsToKeep } from '../../properties/application/hideExtraListings';
import { giveCode } from '../application/giveCode';
import { myPlan } from '../application/myMembership';
import { teamOverview } from '../application/teamOverview';
import { callerId, idFrom, readId } from './request';

/** Pages know a listing by its encoded id, as every listing is answered. */
const withListingIds = <T extends { keep: string[] }>(hiding: T | null): T | null => hiding && { ...hiding, keep: hiding.keep.map(encodeId) };

export const getMyPlan = handle(async (req: Request, res: Response) => {
  const user = await User.findById(callerId(req));
  if (!user) throw AppError.notFound('User not found');
  const plan = await myPlan(user);
  res.json({ success: true, data: { ...plan, hiding: withListingIds(plan.hiding) } });
}, 'Could not load your plan');

export const putKeepListings = handle(async (req: Request, res: Response) => {
  const sent: unknown = req.body?.listingIds;
  const ids = Array.isArray(sent) ? sent.map(readId) : [null];
  if (!ids.every((id): id is string => id !== null)) {
    throw AppError.badRequest('INVALID_LISTINGS', 'Choose the listings to keep online.', 'listingIds');
  }
  res.json({ success: true, data: withListingIds(await chooseListingsToKeep(callerId(req), ids)) });
}, 'Could not save your choice');

export const getTeam = handle(async (req: Request, res: Response) => {
  const agency = await Agency.findById(idFrom(req, 'id'));
  if (!agency) throw AppError.notFound('Agency not found');
  const role = agencyRoleOf(agency, callerId(req));
  if (!isManager(role)) throw AppError.forbidden('AGENCY_MANAGER_REQUIRED', 'Only the owner and admins of the agency can see this');
  res.json({ success: true, data: { ...await teamOverview(agency), canGiveCodes: role === 'owner' } });
}, 'Could not load the team');

export const postGiveCode = handle(async (req: Request, res: Response) => {
  const agency = await giveCode(idFrom(req, 'id'), callerId(req), idFrom(req, 'agentId'));
  res.json({ success: true, data: { ...await teamOverview(agency), canGiveCodes: true } });
}, 'Could not give the code');
