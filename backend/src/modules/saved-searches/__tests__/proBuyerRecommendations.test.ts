/** The listings recommended to a buyer from the place of their last search. */
import mongoose from 'mongoose';
import '../../../__tests__/setup';
import { trackUserActivity } from '../../users';
import { Property } from '../../properties/models';
import { findMatchingProperties } from '../application/proBuyerEmailService';

let made = 0;
async function listing(city: string, country: string, status = 'active') {
  made += 1;
  await Property.collection.insertOne({
    sellerId: new mongoose.Types.ObjectId(), title: `Home ${made}`, city, country, status, createdAt: new Date(2026, 0, made),
  } as never);
}

const buyer = (criteria: Record<string, string>) => {
  const userId = new mongoose.Types.ObjectId().toString();
  trackUserActivity(userId, criteria);
  return userId;
};

const citiesFor = async (criteria: Record<string, string>) =>
  (await findMatchingProperties(buyer(criteria))).map((found: { city: string }) => found.city);

beforeEach(async () => {
  await listing('Tirana', 'Albania');
  await listing('Durrës', 'Albania');
  await listing('Split', 'Croatia');
  await listing('Tirana', 'Albania', 'sold');
});

describe('findMatchingProperties', () => {
  it('finds active listings by any part of the city or country, in any case, newest first', async () => {
    expect(await citiesFor({ city: 'tiran' })).toEqual(['Tirana']);
    expect(await citiesFor({ country: 'ALBANIA' })).toEqual(['Durrës', 'Tirana']);
    expect(await citiesFor({ city: 'Split', country: 'Croatia' })).toEqual(['Split']);
  });

  it('reads the searched place as plain text: pattern characters match only themselves', async () => {
    await listing('Herceg Novi (Igalo)', 'Montenegro');
    // Once a pattern, ".*" recommended every listing.
    expect(await citiesFor({ city: '.*' })).toEqual([]);
    expect(await citiesFor({ city: 'Tirana|Split' })).toEqual([]);
    expect(await citiesFor({ city: 'novi (igalo)' })).toEqual(['Herceg Novi (Igalo)']);
  });

  it('finds nothing for a buyer who has not searched', async () => {
    expect(await findMatchingProperties(new mongoose.Types.ObjectId().toString())).toEqual([]);
  });
});
