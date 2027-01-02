import SavedSearch from '../../../models/SavedSearch';
import type { IUser } from '../../../models/User';
import { readQuota, type QuotaField } from '../../../utils/monthlyQuota';
import { hasMoreThanFree, resolvePlanLimit, type PlanFeature } from '../../../utils/planLimits';
import { listingAllowanceOf } from '../../billing';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { usageLine, type LimitName, type UsageLine } from '../domain/limits';
import { couponsOfPerson } from './couponUsage';

interface Monthly { name: LimitName; feature: PlanFeature; field: QuotaField }

export const MONTHLY: readonly Monthly[] = [
  { name: 'ai_messages', feature: 'AI_MESSAGES', field: 'aiMessagesUsage' },
  { name: 'ai_insights', feature: 'AI_INSIGHTS', field: 'neighborhoodInsights' },
  { name: 'image_descriptions', feature: 'IMAGE_DESCRIPTIONS', field: 'imageDescriptionUsage' },
  { name: 'room_styles', feature: 'ROOM_STYLES', field: 'roomStyleUsage' },
];

const monthlyLine = async (user: IUser, { name, feature, field }: Monthly): Promise<UsageLine> => {
  const [allowed, paid] = await Promise.all([resolvePlanLimit(user, feature), hasMoreThanFree(user, feature)]);
  const { used, resetDate } = readQuota(user, field);
  return usageLine({ name, allowed, used, renewsAt: resetDate, proHelps: !paid });
};

const savedSearchesLine = async (user: IUser): Promise<UsageLine> => {
  const [allowed, used, paid] = await Promise.all([
    resolvePlanLimit(user, 'SAVED_SEARCHES'), SavedSearch.countDocuments({ userId: String(user._id) }), hasMoreThanFree(user, 'SAVED_SEARCHES'),
  ]);
  return usageLine({ name: 'saved_searches', allowed, used, proHelps: !paid });
};

const listingLines = async (user: IUser): Promise<UsageLine[]> => {
  const { own, agency } = await listingAllowanceOf(user);
  const lines = [usageLine({ name: 'listings', allowed: own.limit, used: own.used, renewsAt: own.renewsAt, proHelps: own.per === 'online' })];
  const team = agency ? await memberAgencyOf(user._id) : null;
  if (agency && team) {
    const isOwner = String(team.ownerId) === String(user._id);
    lines.push(usageLine({ name: 'agency_listings', allowed: agency.limit, used: agency.used, renewsAt: agency.renewsAt, sharedBy: team.name, mayAsk: isOwner && agency.runs }));
  }
  return lines;
};

/** Every limit of this account, with what is used of it. */
export const usageOf = async (user: IUser): Promise<UsageLine[]> => {
  const [listings, searches, monthly, coupons] = await Promise.all([
    listingLines(user), savedSearchesLine(user), Promise.all(MONTHLY.map((one) => monthlyLine(user, one))), couponsOfPerson(user),
  ]);
  return [...listings, searches, ...monthly, coupons.line];
};

/** One of them; null when this account does not have it, such as agency listings without an agency. */
export const lineOf = async (user: IUser, name: LimitName): Promise<UsageLine | null> => {
  const monthly = MONTHLY.find((one) => one.name === name);
  if (monthly) return monthlyLine(user, monthly);
  if (name === 'saved_searches') return savedSearchesLine(user);
  if (name === 'promotion_coupons') return (await couponsOfPerson(user)).line;
  return (await listingLines(user)).find((line) => line.name === name) ?? null;
};

