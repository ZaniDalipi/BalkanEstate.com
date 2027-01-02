import { checkEnvironment } from '../../config/environment';
import { apiLogger } from '../../infrastructure/logging/logger';

/**
 * Checks the settings when the server starts. In production a missing or
 * placeholder setting stops it; elsewhere it is a warning. Only names are
 * written, never values.
 */
export const validateEnvironment = (env: NodeJS.ProcessEnv = process.env): void => {
  const { errors, warnings } = checkEnvironment(env);
  for (const warning of warnings) apiLogger.warn(`[ENV WARNING] ${warning}`);
  if (errors.length === 0) return;
  if (env.NODE_ENV === 'production') throw new Error(errors.join('. '));
  for (const error of errors) apiLogger.warn(`[ENV WARNING] ${error}. The application may not work correctly.`);
};
