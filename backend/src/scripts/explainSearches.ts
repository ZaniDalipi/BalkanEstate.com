/**
 * What the database does for typical listing searches: which index it uses and
 * how many listings it reads. Runs the real search on generated listings in an
 * in-memory MongoDB with the profiler on; it never touches a real database.
 *
 *   npm run explain:searches -- 50000
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import '../modules/agencies/infrastructure/models/Agency';
import OpenHouse from '../modules/visits/infrastructure/models/OpenHouse';
import Property from '../modules/properties/infrastructure/models/Property';
import User from '../modules/users/infrastructure/models/User';
import { listListings, mapClusters } from '../modules/properties';

const PLACES = [
  ['Tirana', 'Albania', 41.33, 19.82], ['Durres', 'Albania', 41.32, 19.45], ['Belgrade', 'Serbia', 44.8, 20.46], ['Novi Sad', 'Serbia', 45.25, 19.84],
  ['Split', 'Croatia', 43.51, 16.44], ['Skopje', 'North Macedonia', 42, 21.43], ['Sofia', 'Bulgaria', 42.7, 23.32], ['Athens', 'Greece', 37.98, 23.73],
] as const;
const TYPES = ['apartment', 'house', 'land', 'commercial', 'luxury-villa'];
const TIRANA = { south: '41.25', west: '19.7', north: '41.45', east: '19.95' };

const SEARCHES: [string, Record<string, string>][] = [
  ['No filters', {}],
  ['For sale, 5+ beds', { listingType: 'sale', beds: '5' }],
  ['Albania, 5+ beds', { listingType: 'sale', country: 'albania', beds: '5' }],
  ['One city, cheapest first', { city: 'tirana', sortBy: 'price_asc' }],
  ['Price range, cheapest first', { listingType: 'sale', minPrice: '100000', maxPrice: '150000', sortBy: 'price_asc' }],
  ['One city on the map', { listingType: 'sale', ...TIRANA }],
  ['Map, beds and price', { listingType: 'sale', ...TIRANA, beds: '3', maxPrice: '200000' }],
  ['Rent, let homes too', { listingType: 'rent', saleStatus: 'all' }],
  ['Luxury villas', { propertyType: 'luxury-villa' }],
  ['Text', { query: 'riverside' }],
  ['Amenity', { flags: 'hasPool', ...TIRANA }],
  ['Page 200', { page: '200' }],
];

/** The same listings on every run. */
function generator(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

async function fill(count: number): Promise<void> {
  const random = generator(7);
  const pick = <T>(values: readonly T[]): T => values[Math.floor(random() * values.length)];
  const sellerId = new mongoose.Types.ObjectId();
  for (let made = 0; made < count; made += 5000) {
    const listings = Array.from({ length: Math.min(5000, count - made) }, () => {
      const [city, country, lat, lng] = pick(PLACES);
      const day = new Date(Date.now() - random() * 365 * 86_400_000);
      const status = random() < 0.85 ? 'active' : pick(['sold', 'rented', 'draft']);
      return {
        ...(status === 'sold' ? { soldAt: new Date(day.getTime() + random() * (Date.now() - day.getTime())) } : {}),
        sellerId, city, country, lat: lat + random() / 5 - 0.1, lng: lng + random() / 5 - 0.1, address: 'Main street 1',
        title: random() < 0.005 ? 'Riverside home' : 'Bright home', description: 'Close to shops and schools. '.repeat(10),
        propertyType: pick(TYPES), listingType: random() < 0.7 ? 'sale' : 'rent', status,
        price: Math.round(30_000 + random() ** 2 * 900_000), beds: Math.floor(random() * 7), baths: 1, sqft: Math.round(30 + random() * 200),
        hasPool: random() < 0.1, createdAt: day, lastRenewed: day,
      };
    });
    await Property.collection.insertMany(listings as never);
  }
}

/** The dearest step of what `run` asked of the listings collection. */
async function profiled(run: () => Promise<unknown>) {
  const { db } = mongoose.connection;
  if (!db) throw new Error('Not connected');
  await run(); // The first run also chooses the plan.
  await db.command({ profile: 0 });
  await db.collection('system.profile').drop().catch(() => undefined);
  await db.command({ profile: 2 });
  await run();
  await db.command({ profile: 0 });
  const steps = await db.collection('system.profile')
    .find({ ns: `${db.databaseName}.${Property.collection.name}`, op: { $in: ['query', 'command'] } }).sort({ docsExamined: -1 }).toArray();
  return steps[0];
}

/** Index keys, once each: "IXSCAN { a: 1 }, IXSCAN { a: 1 }" → "a". */
function indexNames(summary: string | undefined): string {
  const keys = [...(summary ?? '').matchAll(/\{ ([^}]*) \}/g)].map(([, key]) => key.replace(/: (-?1|"text")/g, ''));
  return keys.length > 0 ? [...new Set(keys)].join(' + ') : (summary ?? '—');
}

async function main(): Promise<void> {
  const count = Number(process.argv[2]) || 20_000;
  const server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri(), { autoIndex: false });
  await Promise.all([Property.createIndexes(), User.createIndexes(), OpenHouse.createIndexes()]);
  await fill(count);

  const rows = [`${count} listings`, '', '| Search | Request | Index | Listings read | Time (ms) |', '|---|---|---|---|---|'];
  for (const [name, query] of SEARCHES) {
    for (const [request, run] of [
      ['list', () => listListings({ ...query, limit: '100', count: 'false' })],
      ['count', () => listListings({ ...query, limit: '1', page: query.page ?? '2' })],
      ['map', () => mapClusters({ ...query, zoom: query.south ? '12' : '7' })],
    ] as const) {
      const step = await profiled(run);
      rows.push(`| ${name} | ${request} | ${indexNames(step?.planSummary)} | ${step?.docsExamined ?? 0} | ${step?.millis ?? 0} |`);
    }
  }
  process.stdout.write(`${rows.join('\n')}\n`);
  await mongoose.disconnect();
  await server.stop();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
