/** How far each agent is from a place: by their office, their listings, or the places they say they serve. */

import type mongoose from 'mongoose';
import Agent from '../../../models/Agent';
import Property from '../../../models/Property';
import User from '../../../models/User';
import { boundingBox, haversineMetres, placeSpellings, resolveCity, resolveCountryCode } from '../../valuation';
import { SAME_AREA_M, SAME_CITY_M, WIDEST_M, wholePlace, type Place, type Point } from '../domain/nearness';

interface AgentPlace {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  lat?: number | null;
  lng?: number | null;
  serviceAreas?: string[];
}

/** Each seller's closest active listing, in metres. Flat-earth maths: exact enough at this range. */
async function closestListings(spot: Point): Promise<Map<string, number>> {
  const perDegree = 111_320;
  const north = { $multiply: [{ $subtract: ['$lat', spot.lat] }, perDegree] };
  const east = { $multiply: [{ $subtract: ['$lng', spot.lng] }, perDegree * Math.cos((spot.lat * Math.PI) / 180)] };
  const sellers = await Property.aggregate<{ _id: unknown; metres: number }>([
    { $match: { ...boundingBox(spot.lat, spot.lng, WIDEST_M), status: 'active', createdAsRole: 'agent' } },
    { $group: { _id: '$sellerId', metres: { $min: { $sqrt: { $add: [{ $pow: [north, 2] }, { $pow: [east, 2] }] } } } } },
  ]);
  return new Map(sellers.map(({ _id, metres }) => [String(_id), metres]));
}

/** The accounts of agents living in the city. */
async function localsOf(city: RegExp | null): Promise<Set<string>> {
  if (!city) return new Set();
  const accounts = await Agent.distinct('userId', { isActive: true });
  const people = await User.find({ _id: { $in: accounts }, city }).select('_id').lean();
  return new Set(people.map(({ _id }) => String(_id)));
}

/** Agent id → metres from the place. Agents with no tie to it, or further than the widest ring, are left out. */
export async function agentDistances(place: Place): Promise<Map<string, number>> {
  const spot = place.spot ?? resolveCity(place.city, resolveCountryCode(place.country));
  const city = place.city ? wholePlace(place.city, placeSpellings) : null;
  const area = place.area ? wholePlace(place.area, () => []) : null;
  const [listings, locals] = await Promise.all([spot ? closestListings(spot) : new Map<string, number>(), localsOf(city)]);

  const ties: Record<string, unknown>[] = [{ userId: { $in: [...listings.keys(), ...locals] } }];
  if (spot) ties.push(boundingBox(spot.lat, spot.lng, WIDEST_M));
  if (city) ties.push({ serviceAreas: city });
  const agents = await Agent.find({ isActive: true, $or: ties }).select('userId lat lng serviceAreas').lean<AgentPlace[]>();

  const found = new Map<string, number>();
  for (const agent of agents) {
    const serves = (pattern: RegExp | null) => Boolean(pattern && agent.serviceAreas?.some((name) => pattern.test(name)));
    const distances = [listings.get(String(agent.userId)) ?? Infinity];
    if (spot && typeof agent.lat === 'number' && typeof agent.lng === 'number') {
      distances.push(haversineMetres(spot, { lat: agent.lat, lng: agent.lng }));
    }
    if (serves(city) || locals.has(String(agent.userId))) distances.push(SAME_CITY_M);
    // Many cities have a "Centar": the name counts only for an agent already tied to this one.
    if (Math.min(...distances) <= WIDEST_M && serves(area)) distances.push(SAME_AREA_M);
    const metres = Math.min(...distances);
    if (metres <= WIDEST_M) found.set(String(agent._id), metres);
  }
  return found;
}
