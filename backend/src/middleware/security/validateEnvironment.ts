import { missingR2Vars } from '../../infrastructure/storage/r2';
import { apiLogger } from '../../infrastructure/logging/logger';
import { isProduction } from './environment';

/**
 * Validate required environment variables on startup
 * Throws error if critical variables are missing in production
 */
export const validateEnvironment = (): void => {
  const requiredVars = [
    'MONGODB_URI',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
  ];

  const productionRequiredVars = [
    ...requiredVars,
    'ENCRYPTION_KEY',
    'FIELD_ENCRYPTION_KEY',
    'PASSWORD_PEPPER',
    'FINGERPRINT_SECRET',
    'RESEND_API_KEY',
    'FRONTEND_URL',
    'BACKEND_URL',
  ];

  // Optional but recommended variables - warn if missing but don't throw
  const optionalButRecommended = [
    'ANTHROPIC_API_KEY', // every AI text feature (modules/ai)
    'GOOGLE_AI_API_KEY', // the room styler
    'SENTRY_DSN',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
  ];

  const varsToCheck = isProduction ? productionRequiredVars : requiredVars;
  const missing: string[] = [];

  varsToCheck.forEach((varName) => {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  });

  // Image storage (Cloudflare R2) — production can't take uploads without it.
  if (isProduction) {
    missing.push(...missingR2Vars());
  } else if (missingR2Vars().length > 0) {
    apiLogger.warn(`[ENV WARNING] Image uploads are disabled — missing ${missingR2Vars().join(', ')}`);
  }

  // Validate MONGODB_URI format
  const mongoUri = process.env.MONGODB_URI;
  if (mongoUri && !mongoUri.startsWith('mongodb://') && !mongoUri.startsWith('mongodb+srv://')) {
    const formatMsg = 'MONGODB_URI must start with mongodb:// or mongodb+srv://';
    if (isProduction) {
      throw new Error(formatMsg);
    } else {
      apiLogger.warn(`[ENV WARNING] ${formatMsg}`);
    }
  }

  // Check for weak default secrets
  if (process.env.JWT_SECRET === 'secret' || process.env.JWT_SECRET === 'your-secret-key') {
    if (isProduction) {
      throw new Error('JWT_SECRET must be changed from default value in production');
    }
  }

  if (process.env.ENCRYPTION_KEY?.includes('default') || process.env.ENCRYPTION_KEY?.includes('change')) {
    if (isProduction) {
      throw new Error('ENCRYPTION_KEY must be changed from default value in production');
    }
  }

  // Check optional but recommended variables and warn if missing
  const missingOptional: string[] = [];
  optionalButRecommended.forEach((varName) => {
    if (!process.env[varName]) {
      missingOptional.push(varName);
    }
  });

  if (missingOptional.length > 0) {
    apiLogger.warn(
      `[ENV WARNING] Optional but recommended environment variables are not set: ${missingOptional.join(', ')}. ` +
      'Some features (AI, payments, error tracking, OAuth) may not work correctly.'
    );
  }

  if (missing.length > 0) {
    const errorMsg = `Missing required environment variables: ${missing.join(', ')}`;
    if (isProduction) {
      throw new Error(errorMsg);
    } else {
      apiLogger.warn(
        `[ENV WARNING] ${errorMsg}. ` +
        'The application may not function correctly. Set these variables in your .env file.'
      );
    }
  }

};
