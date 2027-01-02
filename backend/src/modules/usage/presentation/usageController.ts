import type { Request } from 'express';
import User, { type IUser } from '../../../models/User';
import { AppError, handle } from '../../../shared/http';
import { integer, oneOf, optional, readFields, text } from '../../../shared/validation';
import { askForMore, openRequestsOf } from '../application/askForMore';
import { usageOf } from '../application/usageOf';
import { LIMITS } from '../domain/limits';

const caller = async (req: Request): Promise<IUser> => {
  const user = await User.findById((req.user as IUser)._id);
  if (!user) throw AppError.notFound('User not found');
  return user;
};
const message = () => optional(text({ max: 1_000 }));

/** GET /api/my-usage */
export const getMyUsage = handle(async (req, res) => {
  const user = await caller(req);
  const [lines, asked] = await Promise.all([usageOf(user), openRequestsOf(user._id)]);
  res.json({ success: true, data: lines.map((line) => ({ ...line, askedAt: asked.get(line.name) ?? null })) });
}, 'Could not load what you have used');

/** POST /api/my-usage/requests { name, wanted?, message? } */
export const postRequest = handle(async (req, res) => {
  const ask = readFields(req.body, { name: oneOf(LIMITS), wanted: optional(integer({ min: 1, max: 10_000 })), message: message() });
  const { name, createdAt } = await askForMore(await caller(req), ask);
  res.status(201).json({ success: true, data: { name, askedAt: createdAt } });
}, 'The request was not sent');

/** POST /api/subscriptions/request-more-listings { message? }: the older address for listings. */
export const postMoreListings = handle(async (req, res) => {
  const { createdAt } = await askForMore(await caller(req), { name: 'listings', ...readFields(req.body ?? {}, { message: message() }) });
  res.json({ success: true, data: { name: 'listings', askedAt: createdAt } });
}, 'The request was not sent');
