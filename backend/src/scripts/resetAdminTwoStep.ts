/**
 * Takes two-step sign-in off one admin account, for an admin who lost both
 * their phone and their recovery codes while no super admin can help. Signs
 * the account out everywhere; the next sign-in connects a new app.
 *
 *   RESET_ADMIN_EMAIL=admin@example.com npm run admin:reset-two-step
 *
 * In production also CONFIRM_PRODUCTION=yes. Whoever can run this can already
 * reach the database, so it opens nothing new. Check first, by phone or in
 * person, that the request really comes from that admin.
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import User from '../models/User';
import { needsSecondStep, removeSecondFactor } from '../modules/identity';
import { scriptLogger } from '../utils/logger';

const log = scriptLogger.child('ResetAdminTwoStep');
const env = process.env.NODE_ENV || 'development';
dotenv.config({ path: path.resolve(__dirname, '../../', env === 'development' ? '.env' : `.env.${env}`) });

const run = async (): Promise<void> => {
  const email = process.env.RESET_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error('RESET_ADMIN_EMAIL is required');
  if (env === 'production' && process.env.CONFIRM_PRODUCTION !== 'yes') throw new Error('Add CONFIRM_PRODUCTION=yes to change the production database');
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');

  await mongoose.connect(process.env.MONGODB_URI);
  const user = await User.findOne({ email });
  if (!user || !needsSecondStep(user)) throw new Error('No admin account has this address');
  await removeSecondFactor(user, 'reset_by_script');
  // The event and the mail are written in the background.
  await new Promise((resolve) => setTimeout(resolve, 3000));
  log.info('Two-step sign-in was removed. The next sign-in asks to connect an authenticator app.');
};

run()
  .catch((error: unknown) => {
    log.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
