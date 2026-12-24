/**
 * Prepares the process before any application module is loaded: environment,
 * error monitoring, environment checks and the payload-encryption key pair.
 *
 * `server.ts` imports this file FIRST. The order matters: modules below read
 * process.env when they are imported.
 */
import '../../config/loadEnv';
import dotenv from 'dotenv';
import { describeMediaStorage } from '../../infrastructure/storage/r2';
import { initSentry } from '../../infrastructure/monitoring/sentry';
import { validateEnvironment } from '../../middleware/security';
import { serverLogger } from '../../infrastructure/logging/logger';
import { initializeKeyPair } from '../../infrastructure/security/payloadEncryption';

const envFile = process.env.NODE_ENV === 'production'
  ? '.env.production'
  : process.env.NODE_ENV === 'staging'
    ? '.env.staging'
    : '.env.development';

dotenv.config({ path: envFile });

// Fallback to .env if environment-specific file doesn't exist
dotenv.config();

serverLogger.info(`🚀 Server starting in ${process.env.NODE_ENV || 'development'} mode`);
serverLogger.info(`🖼️  Image storage: ${describeMediaStorage()}`);
serverLogger.info(`📁 Loading environment from: ${envFile}`);

// Sentry first, so errors below are reported.
initSentry();

// Warns in development, throws in production.
validateEnvironment();

// RSA key pair for client-side payload encryption.
initializeKeyPair();
