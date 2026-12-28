import type { HydratedDocument } from 'mongoose';
import Agency, { type IAgency } from '../../../models/Agency';
import AgencyJoinRequest, { type IAgencyJoinRequest } from '../../../models/AgencyJoinRequest';
import User, { type IUser } from '../../../models/User';
import { tellAgencyManagers } from '../../../infrastructure/realtime/rooms';
import { createNotificationWithPush } from '../../../services/engagementService';
import { AppError } from '../../../shared/http';
import { agencyLogger } from '../../../utils/logger';
import { agencyByInvitationCode, readInvitationCode, requireJoinable } from '../../agencyAccess';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { requirePro } from './joinAgency';

export interface AskInput { agencyId?: string | null; message?: string; invitationCode?: unknown }
export interface Asked { joinRequest: IAgencyJoinRequest; agency: IAgency }

/** Everything that would make the owner's yes impossible is said now. */
const requireMayAsk = async (userId: string): Promise<HydratedDocument<IUser>> => {
  const user = await User.findById(userId);
  if (!user || user.role !== 'agent') throw AppError.forbidden('AGENTS_ONLY', 'Only agents can request to join agencies');
  await requirePro(userId);
  if (await memberAgencyOf(userId)) throw AppError.badRequest('ALREADY_IN_AGENCY', 'You already belong to an agency. Leave it before you join another one.');
  return user;
};

const chosenAgency = async ({ agencyId, invitationCode }: AskInput, userId: string): Promise<IAgency> => {
  if (agencyId === undefined) {
    const found = await agencyByInvitationCode(invitationCode, userId);
    if (!found) throw AppError.notFound('Invalid invitation code');
    return found;
  }
  const agency = agencyId ? await Agency.findById(agencyId) : null;
  if (!agency) throw AppError.notFound('Agency not found');
  if (invitationCode && agency.invitationCode?.toUpperCase() !== (await readInvitationCode(invitationCode, userId))) {
    throw AppError.badRequest('INVALID_INVITATION', 'Invalid invitation code', 'invitationCode');
  }
  return agency;
};

const tellOwner = (agency: IAgency, user: IUser, request: IAgencyJoinRequest): void => {
  const agencyId = String(agency._id);
  tellAgencyManagers(agency, {
    type: 'join-request-new', agencyId,
    joinRequest: {
      _id: String(request._id), agentId: String(user._id), requesterName: user.name, requesterEmail: user.email, message: request.message,
      status: 'pending', requestedAt: request.requestedAt,
    },
  });
  createNotificationWithPush({
    userId: agency.ownerId, type: 'agency_join_request', title: 'New Join Request', priority: 'high',
    message: `${user.name} has requested to join ${agency.name}${request.invitationCode ? ' with an invitation code' : ''}`,
    data: {
      agencyId, agencyName: agency.name, agencySlug: agency.slug, agentId: String(user._id), agentName: user.name, agentEmail: user.email,
      joinRequestId: String(request._id), actionLabel: 'Review Request',
    },
  }).catch((error: unknown) => agencyLogger.error('Telling about a join request failed:', error instanceof Error ? error.message : error));
};

/** An agent asks to join: by the agency's page, or with its invitation code. */
export const askToJoin = async (userId: string, input: AskInput): Promise<Asked> => {
  const user = await requireMayAsk(userId);
  const agency = await chosenAgency(input, userId);
  await requireJoinable(agency, userId);
  if (await AgencyJoinRequest.exists({ agentId: userId, agencyId: agency._id, status: 'pending' })) {
    throw AppError.badRequest('ALREADY_ASKED', 'You already have a pending request to this agency');
  }
  const joinRequest = await AgencyJoinRequest.create({
    agentId: userId, agencyId: agency._id, message: input.message, status: 'pending', requesterEmail: user.email, requesterName: user.name,
    agencyEmail: agency.email, agencyName: agency.name, ...(typeof input.invitationCode === 'string' ? { invitationCode: input.invitationCode } : {}),
  });
  tellOwner(agency, user, joinRequest);
  return { joinRequest, agency };
};
