import type { Types } from 'mongoose';
import AgencyJoinRequest from '../infrastructure/models/AgencyJoinRequest';

/** Marks the agent's pending request to join as approved; null when the agent never asked. */
export const approvePendingJoinRequest = (agentId: unknown, agencyId: unknown, respondedBy: Types.ObjectId | string) =>
  AgencyJoinRequest.findOneAndUpdate(
    { agentId, agencyId, status: 'pending' },
    { $set: { status: 'approved', respondedAt: new Date(), respondedBy } },
  );
