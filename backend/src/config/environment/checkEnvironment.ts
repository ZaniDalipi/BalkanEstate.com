import { ENV_VARIABLES, type EnvVariable } from './variables';

export interface EnvironmentReport { errors: string[]; warnings: string[] }

/** Values copied from a template or a tutorial instead of generated. */
const PLACEHOLDER = /^(secret|password|changeme|change[-_ ]?me.*|your[-_].*|<.*>|xxx+|todo|test|example)$/i;

const isSet = (env: NodeJS.ProcessEnv, name: string): boolean => Boolean(env[name]?.trim());

const problemsOf = (variable: EnvVariable, value: string): { placeholder: boolean; notes: string[] } => ({
  placeholder: variable.secret === true && PLACEHOLDER.test(value.trim()),
  notes: [
    ...(variable.format && !variable.format.test(value.trim()) ? [`${variable.name} does not have the expected format`] : []),
    ...(variable.minLength && value.length < variable.minLength ? [`${variable.name} is shorter than ${variable.minLength} characters`] : []),
  ],
});

/**
 * What is wrong with an environment. Pure: takes the variables, returns names
 * and reasons, never a value. In production `errors` stop the start.
 */
export const checkEnvironment = (env: NodeJS.ProcessEnv): EnvironmentReport => {
  const production = env.NODE_ENV === 'production';
  const errors: string[] = [];
  const warnings: string[] = [];

  const missing = (required: EnvVariable['required']) => ENV_VARIABLES.filter((v) => v.required === required && !isSet(env, v.name)).map((v) => v.name);
  const missingRequired = [...missing('always'), ...(production ? missing('production') : [])];
  if (missingRequired.length > 0) errors.push(`Missing required environment variables: ${missingRequired.join(', ')}`);
  const missingAdvised = missing('advised');
  if (missingAdvised.length > 0) warnings.push(`Not set, so the features that need them are off or weaker: ${missingAdvised.join(', ')}`);

  for (const variable of ENV_VARIABLES) {
    if (!isSet(env, variable.name)) continue;
    const { placeholder, notes } = problemsOf(variable, env[variable.name] as string);
    if (placeholder) errors.push(`${variable.name} still has a placeholder value`);
    for (const note of notes) (variable.name === 'MONGODB_URI' ? errors : warnings).push(note);
  }
  if (/default|change/i.test(env.ENCRYPTION_KEY ?? '')) errors.push('ENCRYPTION_KEY still has a placeholder value');

  if (isSet(env, 'JWT_SECRET') && env.JWT_SECRET === env.JWT_REFRESH_SECRET) {
    warnings.push('JWT_REFRESH_SECRET is the same as JWT_SECRET; they should differ');
  }
  // A VITE_ variable ends up in the website's JavaScript, readable by everyone.
  const exposed = Object.keys(env).filter((name) => /^VITE_/.test(name) && ENV_VARIABLES.some((v) => v.secret && name === `VITE_${v.name}`));
  if (exposed.length > 0) errors.push(`Server secrets must not have a VITE_ copy: ${exposed.join(', ')}`);
  if (!env.NODE_ENV && Object.keys(env).some((name) => name.startsWith('RAILWAY_'))) {
    warnings.push('NODE_ENV is not set on a hosted server: rate limits, HTTPS enforcement and the content policy are off');
  }
  return { errors: [...new Set(errors)], warnings };
};
