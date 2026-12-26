/** Where every agency and agent is, read from the database for the place search and its choices. */

import type { Types } from 'mongoose';
import Agency from '../../../models/Agency';
import Agent from '../../../models/Agent';
import User from '../../../models/User';
import { basedAt, basedIn } from '../domain/basedIn';
import { placeChoices, type PlaceChoice, type Placed } from '../domain/placeChoices';

interface Address {
  _id: Types.ObjectId;
  city?: string;
  country?: string;
}

export async function agencyPlaces(): Promise<Placed[]> {
  const agencies = await Agency.find({}).select('city country address').lean<(Address & { address?: string })[]>();
  return agencies.map(({ _id, city, country, address }) => ({ id: String(_id), home: basedIn(city, country) ?? basedAt(address), serves: [] }));
}

/** An agent is where their account says, else at their office or agency, and wherever they say they work. */
export async function agentPlaces(): Promise<Placed[]> {
  const agents = await Agent.find({ isActive: true }).select('userId agencyId officeAddress serviceAreas').lean<
    { _id: Types.ObjectId; userId: Types.ObjectId; agencyId?: Types.ObjectId; officeAddress?: string; serviceAreas?: string[] }[]
  >();
  const [people, agencies] = await Promise.all([
    User.find({ _id: { $in: agents.map(({ userId }) => userId) } }).select('city country').lean<Address[]>(),
    Agency.find({ _id: { $in: agents.flatMap(({ agencyId }) => agencyId ?? []) } }).select('city country').lean<Address[]>(),
  ]);
  const addresses = new Map([...people, ...agencies].map((address) => [String(address._id), basedIn(address.city, address.country)]));

  return agents.map(({ _id, userId, agencyId, officeAddress, serviceAreas = [] }) => {
    const home = addresses.get(String(userId)) ?? basedAt(officeAddress) ?? addresses.get(String(agencyId)) ?? null;
    // A service area is a bare name, taken to be in the agent's own country unless we know better.
    const serves = serviceAreas.flatMap((area) => {
      const known = basedIn(area, null);
      return known?.country ? known : basedIn(area, home?.country) ?? [];
    });
    return { id: String(_id), home, serves };
  });
}

export const agencyPlaceChoices = async (): Promise<PlaceChoice[]> => placeChoices(await agencyPlaces());
export const agentPlaceChoices = async (): Promise<PlaceChoice[]> => placeChoices(await agentPlaces());
