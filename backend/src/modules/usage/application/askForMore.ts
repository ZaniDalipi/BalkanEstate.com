import type { IUser } from '../../../models/User';
import { notifyAdmins } from '../../../services/adminNotificationService';
import { AppError } from '../../../shared/http';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { LIMIT_WORDS, type LimitName } from '../domain/limits';
import LimitRequest, { type ILimitRequest } from '../infrastructure/models/LimitRequest';
import { lineOf } from './usageOf';

export interface Ask { name: LimitName; wanted?: number; message?: string }

const isDuplicate = (error: unknown): boolean => (error as { code?: number })?.code === 11000;

/** Keeps the request for the team and tells them. Asked again while it is open, what was written now is added to it. */
export const askForMore = async (user: IUser, { name, wanted, message }: Ask): Promise<ILimitRequest> => {
  const line = await lineOf(user, name);
  if (!line?.mayAsk) {
    throw line?.allowed === -1
      ? AppError.badRequest('ALREADY_UNLIMITED', 'Your plan has no limit here.')
      : AppError.forbidden('CANNOT_ASK', line?.sharedBy ? 'Only the owner of the agency can ask for more.' : 'You cannot ask for more of this.');
  }
  const more = { ...(wanted ? { wanted } : {}), ...(message ? { message } : {}) };
  const open = { userId: user._id, name, status: 'open' as const };
  const again = () => LimitRequest.findOneAndUpdate(open, { $set: more }, { new: true });

  const known = await again();
  if (known) return known;
  const agency = line.sharedBy ? await memberAgencyOf(user._id) : null;
  try {
    const request = await LimitRequest.create({ ...open, ...more, ...(agency ? { agencyId: agency._id } : {}) });
    notifyAdmins({ kind: 'limit_requested', name: user.name, email: user.email, what: LIMIT_WORDS[name], used: line.used, allowed: line.allowed, wanted, note: message, agency: agency?.name });
    return request;
  } catch (error) {
    const sentTogether = isDuplicate(error) ? await again() : null;
    if (sentTogether) return sentTogether;
    throw error;
  }
};

/** When each limit was asked for that the team has not answered yet. */
export const openRequestsOf = async (userId: unknown): Promise<Map<LimitName, Date>> => {
  const open = await LimitRequest.find({ userId, status: 'open' }).select('name createdAt').lean();
  return new Map(open.map(({ name, createdAt }) => [name, createdAt]));
};
