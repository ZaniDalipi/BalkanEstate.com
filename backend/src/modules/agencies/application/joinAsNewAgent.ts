import type { HydratedDocument } from 'mongoose';
import type { IAgency } from '../../../models/Agency';
import type { IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { agencyByInvitationCode, requireJoinable } from '../../agencyAccess';
import { joinAgency, requirePro } from './joinAgency';

/** Somebody becomes an agent and names their agency in the same step: the same rules as joining later. */
export const agencyForNewAgent = async (userId: string, invitationCode: unknown): Promise<IAgency> => {
  await requirePro(userId);
  const agency = await agencyByInvitationCode(invitationCode, userId);
  if (!agency) throw new AppError(404, 'INVALID_AGENCY_CODE', 'Invalid agency invitation code. Please check the code and try again.', 'agencyInvitationCode');
  await requireJoinable(agency, userId);
  return agency;
};

export const joinAsNewAgent = async (agency: IAgency, userId: string): Promise<HydratedDocument<IUser>> =>
  (await joinAgency(agency, userId, 'invitation')).user;

/** An account that is only being made has no Pro yet, so it cannot start inside an agency. */
export const refuseAgencyAtSignup = (invitationCode: unknown): void => {
  if (invitationCode) throw AppError.forbidden('PRO_REQUIRED', 'Create your account without an agency first. Then join it with Pro, or with an agent code from the agency.');
};
