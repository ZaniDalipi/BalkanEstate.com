/**
 * Reads everything agent matching needs, from existing profiles only.
 * Nothing here is estimated: a figure the data does not hold is returned as
 * null and scored neutrally by the domain.
 */

import mongoose from 'mongoose';
import { Agent } from '../../agencies/models';
import { Inquiry } from '../../messaging/models';
import { Property } from '../../properties/models';
import { User } from '../../users/models';
import { escapeRegex } from '../../../shared/utils/escapeRegex';
import type { AgentCandidate } from '../domain/agentMatching';
import { citySpellings, resolveCity, type CountryCode } from '../../../shared/places/places';
import AgentReferral from './models/AgentReferral';
import MarketTransaction from './models/MarketTransaction';
import ReferralParticipant from './models/ReferralParticipant';
import { boundingBox } from './evidenceRepository';

const OPEN_REFERRAL = ['SENT_TO_AGENT', 'ACCEPTED', 'CONTACTED', 'CONSULTATION_SCHEDULED'];
const LOCAL_RADIUS_M = 5_000;

interface AgentDoc {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  agencyId?: mongoose.Types.ObjectId;
  agencyName?: string;
  licenseVerified: boolean;
  isActive: boolean;
  languages?: string[];
  serviceAreas?: string[];
  lat?: number;
  lng?: number;
  testimonials?: { userId?: unknown; rating: number }[];
}

export async function findAgentCandidates(q: {
  countryCode: CountryCode;
  cityId?: string;
  cityName?: string;
  lat?: number;
  lng?: number;
  propertyTypes: readonly string[];
  estimateEur: number | null;
}): Promise<AgentCandidate[]> {
  const names = q.cityId ? citySpellings(q.cityId) : q.cityName ? [q.cityName] : [];
  const nameRx = names.map((n) => new RegExp(`^${escapeRegex(n)}$`, 'i'));
  const nearBox = q.lat !== undefined && q.lng !== undefined ? boundingBox(q.lat, q.lng, LOCAL_RADIUS_M) : null;

  // Agents with local listings, a local office, or the city in their service areas.
  const localSellers = nearBox
    ? await Property.distinct('sellerId', { ...nearBox, status: 'active', listingType: 'sale', createdAsRole: 'agent' })
    : [];
  const or: Record<string, unknown>[] = [{ userId: { $in: localSellers } }];
  if (nameRx.length) or.push({ serviceAreas: { $in: nameRx } });
  if (q.lat !== undefined && q.lng !== undefined) or.push(boundingBox(q.lat, q.lng, LOCAL_RADIUS_M * 3));
  const agents = await Agent.find({ $or: or })
    .select('userId agencyId agencyName licenseVerified isActive languages serviceAreas lat lng testimonials')
    .limit(200)
    .lean<AgentDoc[]>();
  if (agents.length === 0) return [];

  const userIds = agents.map((a) => a.userId);
  const agentIds = agents.map((a) => a._id);
  const since = new Date(Date.now() - 180 * 86_400_000);
  const [users, nearby, allListings, sales, inquiries, participants, openRefs] = await Promise.all([
    User.find({ _id: { $in: userIds } }).select('name avatarUrl').lean<{ _id: mongoose.Types.ObjectId; name: string; avatarUrl?: string }[]>(),
    nearBox
      ? Property.aggregate<{ _id: mongoose.Types.ObjectId; total: number; similar: number; band: number }>([
        { $match: { ...nearBox, sellerId: { $in: userIds }, status: 'active', listingType: 'sale' } },
        { $group: {
          _id: '$sellerId', total: { $sum: 1 },
          similar: { $sum: { $cond: [{ $in: ['$propertyType', [...q.propertyTypes]] }, 1, 0] } },
          band: { $sum: q.estimateEur === null ? 0 : { $cond: [{ $and: [{ $gte: ['$price', q.estimateEur * 0.6] }, { $lte: ['$price', q.estimateEur * 1.4] }] }, 1, 0] } },
        } },
      ])
      : Promise.resolve([]),
    Property.aggregate<{ _id: mongoose.Types.ObjectId; total: number; sameType: number }>([
      { $match: { sellerId: { $in: userIds }, status: 'active', listingType: 'sale' } },
      { $group: { _id: '$sellerId', total: { $sum: 1 }, sameType: { $sum: { $cond: [{ $in: ['$propertyType', [...q.propertyTypes]] }, 1, 0] } } } },
    ]),
    nearBox
      ? MarketTransaction.aggregate<{ _id: mongoose.Types.ObjectId; n: number }>([
        { $match: { ...nearBox, contributorUserId: { $in: userIds }, status: 'verified' } },
        { $group: { _id: '$contributorUserId', n: { $sum: 1 } } },
      ])
      : Promise.resolve([]),
    Inquiry.aggregate<{ _id: mongoose.Types.ObjectId; total: number; replied: number; hours: number[] }>([
      { $match: { recipientId: { $in: userIds }, createdAt: { $gte: since } } },
      { $group: {
        _id: '$recipientId', total: { $sum: 1 },
        replied: { $sum: { $cond: [{ $ifNull: ['$repliedAt', false] }, 1, 0] } },
        hours: { $push: { $cond: [{ $ifNull: ['$repliedAt', false] }, { $divide: [{ $subtract: ['$repliedAt', '$createdAt'] }, 3_600_000] }, '$$REMOVE'] } },
      } },
    ]),
    ReferralParticipant.find({ agentId: { $in: agentIds } }).lean(),
    AgentReferral.aggregate<{ _id: mongoose.Types.ObjectId; n: number }>([
      { $match: { agentId: { $in: agentIds }, status: { $in: OPEN_REFERRAL } } },
      { $group: { _id: '$agentId', n: { $sum: 1 } } },
    ]),
  ]);

  const byId = <T extends { _id: { toString(): string } }>(xs: T[]) => new Map(xs.map((x) => [x._id.toString(), x]));
  const userMap = byId(users);
  const nearbyMap = byId(nearby);
  const listingMap = byId(allListings);
  const salesMap = byId(sales);
  const inquiryMap = byId(inquiries);
  const openMap = byId(openRefs);
  const partMap = new Map(participants.map((p) => [p.agentId.toString(), p]));

  return agents.map((a) => {
    const uid = a.userId.toString();
    const near = nearbyMap.get(uid);
    const all = listingMap.get(uid);
    const inq = inquiryMap.get(uid);
    const part = partMap.get(a._id.toString());
    const hours = [...(inq?.hours ?? [])].sort((x, y) => x - y);
    const verifiedReviews = (a.testimonials ?? []).filter((t) => !!t.userId && t.rating >= 1 && t.rating <= 5);
    return {
      agentId: a._id.toString(),
      userId: uid,
      agencyId: a.agencyId?.toString() ?? null,
      name: userMap.get(uid)?.name ?? '',
      agencyName: a.agencyName ?? null,
      photoUrl: userMap.get(uid)?.avatarUrl ?? null,
      licenseVerified: !!a.licenseVerified,
      active: !!a.isActive,
      participation: part ? { status: part.status, capacity: part.capacity, openReferrals: openMap.get(a._id.toString())?.n ?? 0 } : null,
      serviceCityIds: (a.serviceAreas ?? []).map((s) => resolveCity(s, q.countryCode)?.id).filter((x): x is string => !!x),
      office: a.lat !== undefined && a.lng !== undefined && a.lat !== null && a.lng !== null ? { lat: a.lat, lng: a.lng } : null,
      languages: a.languages ?? [],
      similarListingsNearby: near?.similar ?? 0,
      listingsNearby: near?.total ?? 0,
      verifiedSalesNearby: salesMap.get(uid)?.n ?? 0,
      categoryShare: all && all.total >= 3 ? all.sameType / all.total : null,
      priceSegmentShare: near && near.total >= 3 && q.estimateEur !== null ? near.band / near.total : null,
      // Below five inquiries the rate says nothing; leave it unknown.
      responseRate: inq && inq.total >= 5 ? inq.replied / inq.total : null,
      medianResponseHours: hours.length >= 5 ? hours[Math.floor(hours.length / 2)] : null,
      verifiedReviewCount: verifiedReviews.length,
      verifiedReviewAverage: verifiedReviews.length ? verifiedReviews.reduce((s, t) => s + t.rating, 0) / verifiedReviews.length : null,
    };
  }).filter((c) => c.name !== '');
}
