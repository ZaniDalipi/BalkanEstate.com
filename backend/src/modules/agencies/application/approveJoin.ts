import Agency, { type IAgency } from '../../../models/Agency';
import AgencyJoinRequest, { type IAgencyJoinRequest } from '../../../models/AgencyJoinRequest';
import User from '../../../models/User';
import { AppError } from '../../../shared/http';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { joinAgency, requirePro } from './joinAgency';

const respond = (request: IAgencyJoinRequest, byUserId: string) =>
  AgencyJoinRequest.updateOne({ _id: request._id }, { $set: { status: 'approved', respondedAt: new Date(), respondedBy: byUserId } });

/** The agent may have ended their plan, or joined somewhere else, since they asked. */
const requireStillFree = async (agentId: string): Promise<void> => {
  if (!(await User.exists({ _id: agentId }))) throw AppError.notFound('Agent not found');
  if (await memberAgencyOf(agentId)) throw AppError.badRequest('ALREADY_IN_AGENCY', 'Agent has already joined another agency');
  await requirePro(agentId).catch(() => {
    throw AppError.forbidden('PRO_REQUIRED', 'This agent no longer has an active Pro plan and cannot join the agency. You can give them an agent code instead.');
  });
};

const letIn = async (agency: IAgency, request: IAgencyJoinRequest, byUserId: string): Promise<IAgency> => {
  const agentId = String(request.agentId);
  await requireStillFree(agentId);
  const { agency: joined } = await joinAgency(agency, agentId, 'request');
  await respond(request, byUserId);
  return joined;
};

/** The owner says yes to a request. */
export const approveJoin = async (requestId: string, byUserId: string): Promise<IAgencyJoinRequest> => {
  const request = await AgencyJoinRequest.findById(requestId);
  if (!request) throw AppError.notFound('Join request not found');
  const agency = await Agency.findById(request.agencyId);
  if (!agency) throw AppError.notFound('Agency not found');
  if (String(agency.ownerId) !== byUserId) throw AppError.forbidden('OWNER_ONLY', 'Only agency owner can approve requests');
  if (request.status !== 'pending') throw AppError.badRequest('ALREADY_ANSWERED', 'This request has already been processed');
  await letIn(agency, request, byUserId);
  return (await AgencyJoinRequest.findById(requestId)) ?? request;
};

/** The owner adds an agent by name; also here only somebody who asked to join. */
export const addAgent = async (agencyId: string, byUserId: string, agentId: string): Promise<IAgency> => {
  const agency = await Agency.findById(agencyId);
  if (!agency) throw AppError.notFound('Agency not found');
  if (String(agency.ownerId) !== byUserId) throw AppError.forbidden('OWNER_ONLY', 'Not authorized to modify this agency');
  const agent = await User.findById(agentId).select('role').lean();
  if (!agent) throw AppError.notFound('Agent user not found');
  if (agent.role !== 'agent') throw AppError.badRequest('AGENTS_ONLY', 'User must have agent role');
  if (agency.agents.some((id) => String(id) === agentId)) throw AppError.badRequest('ALREADY_MEMBER', 'Agent is already part of this agency');
  const request = await AgencyJoinRequest.findOne({ agentId, agencyId, status: 'pending' });
  if (!request) throw AppError.forbidden('JOIN_REQUEST_REQUIRED', 'This agent has not asked to join your agency');
  return letIn(agency, request, byUserId);
};
