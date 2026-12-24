/**
 * The whole server's contract: every endpoint with its middleware, every
 * collection with its indexes, and every schedule. Moving code between modules
 * must leave these snapshots untouched; a changed line is an API, database or
 * schedule change and needs a reason.
 */
process.env.SKIP_TEST_DB = 'true';
process.env.FRONTEND_DIST_PATH = '/nonexistent';

import mongoose from 'mongoose';
import { recordMountPaths, routeTable } from './helpers/routeTable';

const schedules: string[] = [];
jest.mock('node-cron', () => {
  const schedule = (expression: string, _run: unknown, options?: { timezone?: string }) => {
    schedules.push(options?.timezone ? `${expression} (${options.timezone})` : expression);
    return { stop: () => undefined, start: () => undefined };
  };
  return { __esModule: true, schedule, getTasks: () => new Map(), default: { schedule } };
});

recordMountPaths();

const connect = jest.spyOn(mongoose, 'connect');

describe('application contract', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createApp } = require('../composition/createApp') as typeof import('../composition/createApp');
  const app = createApp();

  it('builds the app without connecting or scheduling anything', () => {
    expect(connect).not.toHaveBeenCalled();
    expect(schedules).toEqual([]);
  });

  it('keeps every endpoint, its middleware and their order', () => {
    expect(routeTable(app)).toMatchSnapshot();
  });

  it('keeps every model, collection and index', () => {
    const models = mongoose.modelNames().sort().map(name => {
      const model = mongoose.model(name);
      return {
        name,
        collection: model.collection.name,
        paths: Object.keys(model.schema.paths).sort().join(' '),
        indexes: model.schema.indexes().map(index => JSON.stringify(index)),
      };
    });
    expect(models).toMatchSnapshot();
  });

  it('keeps every cron schedule, each registered once', () => {
    jest.useFakeTimers();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { registerJobs } = require('../composition/registerJobs') as typeof import('../composition/registerJobs');
    registerJobs();
    expect([...schedules].sort()).toMatchSnapshot();
    jest.useRealTimers();
  });
});
