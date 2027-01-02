import Agency from '../../../models/Agency';
import Product from '../../../models/Product';
import User, { type IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import type { LimitName, UsageLine } from '../domain/limits';
import LimitRequest, { type ILimitRequest, type RequestStatus } from '../infrastructure/models/LimitRequest';
import { grantMore, type Given } from './grantMore';
import { tellAnswer } from './tellAnswer';
import { lineOf } from './usageOf';

const PAGE_SIZE = 20;

export interface RequestView {
  id: string;
  name: LimitName;
  status: RequestStatus;
  askedAt: Date;
  wanted?: number;
  message?: string;
  person: { id: string; name: string; email: string; plan: string | null } | null;
  agency?: string;
  /** What they have now; only while the request is open. */
  now: Pick<UsageLine, 'allowed' | 'used' | 'renewsAt'> | null;
  granted?: number;
  reason?: string;
  decidedAt?: Date;
}

const planNameOf = async ({ subscriptionPlan }: IUser): Promise<string | null> => (
  subscriptionPlan ? (await Product.findOne({ productId: subscriptionPlan }).select('name').lean())?.name ?? subscriptionPlan : null);

export const viewRequest = async (request: ILimitRequest): Promise<RequestView> => {
  const { name, status, createdAt, wanted, message, granted, reason, decidedAt } = request;
  const user = await User.findById(request.userId);
  const [plan, agency, line] = await Promise.all([
    user && planNameOf(user), request.agencyId ? Agency.findById(request.agencyId).select('name').lean() : null, user && status === 'open' ? lineOf(user, name) : null,
  ]);
  return {
    id: String(request._id), name, status, askedAt: createdAt, wanted, message, granted, reason, decidedAt, agency: agency?.name,
    person: user && { id: String(user._id), name: user.name, email: user.email, plan },
    now: line && { allowed: line.allowed, used: line.used, renewsAt: line.renewsAt },
  };
};

export const listRequests = async ({ status, page = 1 }: { status?: RequestStatus; page?: number }) => {
  const filter = status ? { status } : {};
  const [requests, total] = await Promise.all([
    LimitRequest.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE), LimitRequest.countDocuments(filter),
  ]);
  return { items: await Promise.all(requests.map(viewRequest)), total, page, pageSize: PAGE_SIZE };
};

/** Closes it in one step, so two people who answer at once do not both add something. */
const close = async (id: string, answer: Partial<ILimitRequest>, adminId: string): Promise<ILimitRequest> => {
  const closed = await LimitRequest.findOneAndUpdate({ _id: id, status: 'open' }, { $set: { ...answer, decidedAt: new Date(), decidedBy: adminId } }, { new: true });
  if (closed) return closed;
  throw (await LimitRequest.exists({ _id: id })) ? AppError.conflict('ALREADY_ANSWERED', 'Somebody already answered this request.') : AppError.notFound('Request not found');
};

const reopen = (id: string) => LimitRequest.updateOne({ _id: id }, { $set: { status: 'open' }, $unset: { granted: 1, decidedAt: 1, decidedBy: 1 } });

export const grantRequest = async (id: string, given: Given, adminId: string): Promise<ILimitRequest> => {
  const request = await close(id, { status: 'granted', granted: given.amount }, adminId);
  try {
    const user = await User.findById(request.userId);
    if (!user) throw AppError.notFound('This account does not exist any more.');
    const added = await grantMore(user, request.name, given, request.agencyId);
    await tellAnswer(request, added);
    return request;
  } catch (error) {
    await reopen(id);
    throw error;
  }
};

export const declineRequest = async (id: string, reason: string | undefined, adminId: string): Promise<ILimitRequest> => {
  const request = await close(id, { status: 'declined', ...(reason ? { reason } : {}) }, adminId);
  await tellAnswer(request);
  return request;
};
