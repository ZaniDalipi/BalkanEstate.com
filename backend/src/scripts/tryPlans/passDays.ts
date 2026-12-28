import mongoose from 'mongoose';
import Agency from '../../models/Agency';
import Subscription from '../../models/Subscription';
import { regularCheck, remindOfEnding } from '../../modules/agencies';
import { endFeaturedPeriods } from '../../modules/promotions';
import { updateExpiredSubscriptions } from '../../services/subscriptionPaymentService';

/** Lets time pass in a test database: everything stored moves into the past, and the regular jobs run each day. */

const DAY = 86_400_000;
/** Somebody stays signed in, and codes that stop guessing keep their own time. */
const KEEP = /session|token|ratelimit|loginattempt|agenda/i;

type Value = unknown;

const earlier = (value: Value, by: number): Value => {
  if (value instanceof Date) return new Date(value.getTime() - by);
  if (Array.isArray(value)) return value.map((one) => earlier(one, by));
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, earlier(one, by)]));
  }
  return value;
};

const holdsDate = (value: Value): boolean => value instanceof Date
  || (Array.isArray(value) ? value.some(holdsDate) : !!value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype && Object.values(value).some(holdsDate));

/** Moves every date in the database back, so that today is `days` later for everything in it. */
export const moveBack = async (days: number): Promise<void> => {
  const db = mongoose.connection.db;
  if (!db) throw new Error('No database');
  for (const { name } of await db.listCollections().toArray()) {
    if (KEEP.test(name) || name.startsWith('system.')) continue;
    const collection = db.collection(name);
    const changes = [];
    for await (const { _id, ...rest } of collection.find()) {
      const dated = Object.fromEntries(Object.entries(rest).filter(([, value]) => holdsDate(value)));
      if (Object.keys(dated).length > 0) changes.push({ updateOne: { filter: { _id }, update: { $set: earlier(dated, days * DAY) as Record<string, unknown> } } });
    }
    if (changes.length > 0) await collection.bulkWrite(changes, { ordered: false });
  }
};

export interface PassedDays { days: number; agenciesEnded: number; plansEnded: number; hidden: number; reminded: number }

/** The jobs that the site runs by itself, once. */
export const runJobs = async (): Promise<Omit<PassedDays, 'days'>> => {
  const reminded = await remindOfEnding();
  await updateExpiredSubscriptions();
  await endFeaturedPeriods();
  return { reminded, ...(await regularCheck()) };
};

/** Day after day, because a notice of 7 days starts on the day a plan ends. */
export const passDays = async (days: number): Promise<PassedDays> => {
  const total: PassedDays = { days, agenciesEnded: 0, plansEnded: 0, hidden: 0, reminded: 0 };
  for (let day = 0; day < days; day += 1) {
    await moveBack(1);
    const done = await runJobs();
    total.agenciesEnded += done.agenciesEnded;
    total.plansEnded += done.plansEnded;
    total.hidden += done.hidden;
    total.reminded += done.reminded;
  }
  return total;
};

/** Ends the plans of these people now, and of the agency they own, as if nothing was renewed. */
export const endPlans = async (people: readonly { _id: unknown }[]): Promise<void> => {
  const now = Date.now();
  const past = new Date(now - 1000);
  const ids = people.map(({ _id }) => _id);
  await Subscription.updateMany({ userId: { $in: ids }, expirationDate: { $gt: new Date(now) } }, { $set: { expirationDate: past, autoRenewing: false } });
  await Agency.updateMany({ ownerId: { $in: ids } }, { $set: { 'subscription.expiresAt': past } });
  await runJobs();
};
