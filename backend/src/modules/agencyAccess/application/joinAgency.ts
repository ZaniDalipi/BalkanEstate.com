import Agency, { type IAgency } from '../../../models/Agency';
import { AppError } from '../../../shared/http';
import { agencyPlanRuns } from '../../billing/domain/agencyYear';

/** What has to be true for every way into an agency. */
export const requireJoinable = async (agency: IAgency, userId: string): Promise<void> => {
  if (!agencyPlanRuns(agency)) {
    throw AppError.forbidden('AGENCY_SUBSCRIPTION_INACTIVE', 'Agency subscription is no longer active. Nobody can join it at the moment.');
  }
  if (String(agency.ownerId) === userId || agency.agents.some((id) => String(id) === userId)) {
    throw AppError.badRequest('ALREADY_MEMBER', 'You are already a member of this agency');
  }
  if (await Agency.exists({ ownerId: userId })) {
    throw AppError.forbidden('OWNS_AGENCY', 'Agency owners cannot join another agency. Transfer or delete your own agency first.');
  }
};
