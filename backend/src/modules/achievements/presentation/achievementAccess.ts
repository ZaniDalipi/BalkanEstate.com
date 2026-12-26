import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import Agency from '../../../models/Agency';
import { answerAppError, AppError } from '../../../shared/http';
import { objectId } from '../../../shared/validation';
import { agencyRoleOf, isManager } from '../../agencyAccess';
import type { AchievementOwner } from '../application/achievementStore';

const idIn = (req: Request, name: string): string => {
  const id = objectId()(req.params[name]);
  if (id.ok === false) throw AppError.badRequest('INVALID_ID', `Invalid ${name} format`, name);
  return id.value;
};
export const accountIdOf = (req: Request): string => String(req.user!._id);

export const agencyIn = (req: Request): AchievementOwner => ({ kind: 'agency', id: idIn(req, 'agencyId') });
export const userIn = (req: Request): AchievementOwner => ({ kind: 'user', id: idIn(req, 'userId') });
export const ownAccount = (req: Request): AchievementOwner => ({ kind: 'user', id: accountIdOf(req) });
export const namedOwner = (req: Request): AchievementOwner => {
  const { type } = req.params;
  if (type !== 'user' && type !== 'agency') throw AppError.badRequest('INVALID_TYPE', 'Invalid type. Must be "user" or "agency"', 'type');
  return { kind: type, id: idIn(req, 'entityId') };
};

const refuse = (req: Request, reason: string, message: string): never => {
  recordSecurityEvent({ type: 'access.denied', req, userId: accountIdOf(req), details: { reason } });
  throw AppError.forbidden('NOT_YOURS_TO_CHANGE', message);
};
const before = (check: (req: Request) => Promise<void> | void): RequestHandler => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve().then(() => check(req)).then(() => next(), (error: unknown) => { if (!answerAppError(error, res)) next(error); });
};

/** Both come before the file is read, so nobody can make the server read files for nothing. */
export const agentsOnly = before((req) => { if (req.user!.role !== 'agent') refuse(req, 'agents_only', 'Only agents can add achievements'); });
export const agencyManagersOnly = before(async (req) => {
  const agency = await Agency.findById(agencyIn(req).id).select('ownerId admins agents').lean();
  if (!agency) throw AppError.notFound('Agency not found');
  if (!isManager(agencyRoleOf(agency, accountIdOf(req)))) refuse(req, 'agency_manager', 'Only the agency owner and agency admins can change its achievements');
});
