import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { DATABASE_PORT } from './environment';

/** A database that lives in memory and is gone when the site stops. Payments need a replica set, for their transactions. */
export const startDatabase = async (): Promise<void> => {
  const server = await MongoMemoryReplSet.create({ replSet: { name: 'try-plans', count: 1, storageEngine: 'wiredTiger' }, instanceOpts: [{ port: DATABASE_PORT }] });
  if (!server.getUri().includes(`:${DATABASE_PORT}`)) {
    await server.stop();
    throw new Error(`Port ${DATABASE_PORT} is taken. Is the test site running already? Stop it first.`);
  }
};
