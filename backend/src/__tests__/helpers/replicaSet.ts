import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

/**
 * Payments run in database transactions, which a single test server refuses.
 * Import this first and call it once in a suite that activates a plan.
 */
process.env.SKIP_TEST_DB = 'true';

export const useReplicaSet = (): void => {
  let server: MongoMemoryReplSet | undefined;
  beforeAll(async () => {
    server = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
    await mongoose.connect(server.getUri());
    // Collections and their unique indexes cannot be made inside a transaction.
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  }, 60_000);
  afterEach(async () => { await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({}))); });
  afterAll(async () => { await server?.stop(); });
};
