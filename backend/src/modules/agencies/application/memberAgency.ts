import Agency from '../infrastructure/models/Agency';

/** The agency an account really belongs to: it owns it, or stands in its list of agents. */
export const memberAgencyOf = (userId: unknown) => Agency.findOne({ $or: [{ ownerId: userId }, { agents: userId }] });
