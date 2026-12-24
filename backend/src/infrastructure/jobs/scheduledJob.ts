import * as cron from 'node-cron';
import mongoose from 'mongoose';
import { cronLogger } from '../logging/logger';

/** Something a module wants done on a schedule. The module says what and when; the composition root starts it. */
export interface ScheduledJob {
  /** Shown in the logs when the job is skipped or fails. */
  name: string;
  /** Cron expression, in the server's time zone. */
  schedule: string;
  /** Skip a run while MongoDB is not connected, instead of letting it fail. */
  requiresDatabase?: boolean;
  run: () => Promise<void>;
}

const isDatabaseConnected = (): boolean => mongoose.connection.readyState === 1;

/** One run of a job. Never throws: a failed run is logged and the next one still happens. */
export const runScheduledJob = async (job: ScheduledJob): Promise<void> => {
  if (job.requiresDatabase && !isDatabaseConnected()) {
    cronLogger.info(`⏭️ Skipping ${job.name} - MongoDB not connected`);
    return;
  }
  try {
    await job.run();
  } catch (error) {
    cronLogger.error(`Scheduled job failed (${job.name}):`, error);
  }
};

/** Puts the jobs on their schedules. Refuses two jobs with one name: that is a job registered twice. */
export const scheduleJobs = (jobs: readonly ScheduledJob[]): void => {
  const names = new Set<string>();
  for (const job of jobs) {
    if (names.has(job.name)) throw new Error(`Scheduled job registered twice: ${job.name}`);
    names.add(job.name);
  }
  for (const job of jobs) cron.schedule(job.schedule, () => runScheduledJob(job));
};
