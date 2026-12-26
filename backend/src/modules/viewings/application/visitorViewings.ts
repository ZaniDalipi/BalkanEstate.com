import type { IUser } from '../../../models/User';
import Viewing, { type IViewing } from '../../../models/Viewing';

const NEWEST = 100;

interface ListingSummary { _id: unknown; title?: string; propertyType?: string; city?: string; country?: string; address?: string; imageUrl?: string }

export interface VisitorViewing {
  id: unknown;
  property: ListingSummary | null;
  sellerName?: string;
  date: Date;
  timeSlot: string;
  status: IViewing['status'];
  cancelReason?: string;
  message?: string;
  createdAt: Date;
}

/**
 * Their own requests. One sent without signing in, or before requests knew
 * the account, belongs to whoever proved that its email address is theirs.
 */
const sentBy = (user: Pick<IUser, '_id' | 'email' | 'isEmailVerified'>) => ({
  $or: [
    { visitorId: user._id },
    ...(user.isEmailVerified ? [{ visitorId: { $exists: false }, visitorEmail: user.email.toLowerCase() }] : []),
  ],
});

export const viewingsOfVisitor = async (user: Pick<IUser, '_id' | 'email' | 'isEmailVerified'>): Promise<VisitorViewing[]> => {
  const viewings = await Viewing.find(sentBy(user))
    .sort({ createdAt: -1 })
    .limit(NEWEST)
    .populate('propertyId', 'title propertyType city country address imageUrl')
    .populate('sellerId', 'name')
    .lean();
  return viewings.map((viewing) => ({
    id: viewing._id,
    property: viewing.propertyId as unknown as ListingSummary | null,
    sellerName: (viewing.sellerId as unknown as { name?: string } | null)?.name,
    date: viewing.date,
    timeSlot: viewing.timeSlot,
    status: viewing.status,
    cancelReason: viewing.cancelReason,
    message: viewing.visitorMessage,
    createdAt: viewing.createdAt,
  }));
};
