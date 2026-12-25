import express, { type Router } from 'express';
import mongoose from 'mongoose';
import '../../models/Agency';
import '../../models/User';
import { generateAccessToken, generateChangeConfirmation } from '../../utils/jwt';
import { isAdminRole } from '../../utils/roleChangePolicy';
import { createTestUserInDb } from '../setup';

/** Synthetic people and organisations for the security suites. Nothing here is real data. */

let sequence = 0;
const next = (): number => (sequence += 1);
const DAY = 86_400_000;

export const PASSWORD = 'S3cur€Pass!x9Kw';

export interface Person { id: string; email: string; auth: { Authorization: string; 'X-Change-Confirmation'?: string } }

/** What an admin sends with a change: signed in with the second step, and just confirmed that it is them. */
export const adminHeaders = (id: string) => ({ Authorization: `Bearer ${generateAccessToken(id, 0, true)}`, 'X-Change-Confirmation': generateChangeConfirmation(id) });

/** Signed in the way their role asks for; an admin may change things right away. */
export const signInAs = async (overrides: Record<string, unknown> = {}): Promise<Person> => {
  const user = await createTestUserInDb({ email: `person-${Date.now()}-${next()}@example.com`, ...overrides });
  const id = String(user._id);
  return { id, email: user.email, auth: isAdminRole(user.role) ? adminHeaders(id) : { Authorization: `Bearer ${generateAccessToken(id)}` } };
};

export const appWith = (path: string, router: Router): express.Express => {
  const app = express();
  app.use(express.json());
  app.use(path, router);
  return app;
};

export const makeAgency = async (owner: Person, overrides: Record<string, unknown> = {}) => {
  const n = next();
  return mongoose.model('Agency').create({
    name: `Agency ${n}`,
    slug: `agency-${Date.now()}-${n}`,
    email: `agency-${Date.now()}-${n}@example.com`,
    phone: '+38269000000',
    city: 'Budva',
    country: 'Montenegro',
    ownerId: owner.id,
    agents: [owner.id],
    invitationCode: `AGY-SECRET-${n}`,
    subscription: { status: 'active', startDate: new Date(Date.now() - DAY), expiresAt: new Date(Date.now() + 300 * DAY), amount: 1000, currency: 'EUR', autoRenew: false },
    ...overrides,
  });
};
