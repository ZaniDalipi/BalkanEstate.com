process.env.SKIP_TEST_DB = 'true';

import mongoose from 'mongoose';

const schedule = jest.fn();
jest.mock('node-cron', () => ({ __esModule: true, schedule: (...args: unknown[]) => schedule(...args) }));

import { runScheduledJob, scheduleJobs, type ScheduledJob } from '../scheduledJob';

const job = (over: Partial<ScheduledJob> = {}): ScheduledJob => ({
  name: 'test job',
  schedule: '0 * * * *',
  run: jest.fn(async () => undefined),
  ...over,
});

describe('scheduled jobs', () => {
  beforeEach(() => schedule.mockClear());

  it('registers each job once, on its own schedule', () => {
    scheduleJobs([job({ name: 'a', schedule: '1 * * * *' }), job({ name: 'b', schedule: '2 * * * *' })]);
    expect(schedule.mock.calls.map(([expression]) => expression)).toEqual(['1 * * * *', '2 * * * *']);
  });

  it('refuses the same job twice, and then schedules nothing', () => {
    expect(() => scheduleJobs([job(), job()])).toThrow('registered twice: test job');
    expect(schedule).not.toHaveBeenCalled();
  });

  it('skips a job that needs the database while there is none', async () => {
    expect(mongoose.connection.readyState).toBe(0); // this suite never connects
    const needsDb = job({ requiresDatabase: true });
    const anyTime = job();
    await runScheduledJob(needsDb);
    await runScheduledJob(anyTime);
    expect(needsDb.run).not.toHaveBeenCalled();
    expect(anyTime.run).toHaveBeenCalledTimes(1);
  });

  it('survives a failing run', async () => {
    await expect(runScheduledJob(job({ run: async () => { throw new Error('boom'); } }))).resolves.toBeUndefined();
  });
});
