process.env.SKIP_TEST_DB = 'true';

import fs from 'fs';
import path from 'path';
import { renderEnvExample } from '../../config/environment/example';
import { checkEnvironment, ENV_VARIABLES } from '../../config/environment';
import { validateEnvironment } from '../../middleware/security';

/** A complete production environment made of generated, meaningless values. */
const complete = (): NodeJS.ProcessEnv => {
  const env: NodeJS.ProcessEnv = { NODE_ENV: 'production' };
  for (const v of ENV_VARIABLES) if (v.required) env[v.name] = `${v.name.toLowerCase()}-${'x'.repeat(40)}`;
  return {
    ...env,
    MONGODB_URI: 'mongodb://127.0.0.1/fixture', REDIS_URL: 'redis://127.0.0.1', PAYSERA_PROJECT_ID: '1',
    FRONTEND_URL: 'https://site.test', BACKEND_URL: 'https://api.test', R2_PUBLIC_URL: 'https://media.test',
  };
};

describe('environment', () => {
  it('accepts a complete production environment', () => {
    expect(checkEnvironment(complete())).toEqual({ errors: [], warnings: [] });
    expect(() => validateEnvironment(complete())).not.toThrow();
  });

  it('stops production without a required secret, naming it', () => {
    const env = { ...complete(), JWT_SECRET: '' };
    expect(() => validateEnvironment(env)).toThrow(/JWT_SECRET/);
    expect(() => validateEnvironment({ ...env, NODE_ENV: 'development' })).not.toThrow();
  });

  it.each(['secret', 'your-secret-key', 'changeme'])('refuses the placeholder "%s"', (value) => {
    expect(checkEnvironment({ ...complete(), JWT_SECRET: value }).errors).toEqual(['JWT_SECRET still has a placeholder value']);
  });

  it('never repeats a value', () => {
    const env = { ...complete(), JWT_SECRET: 'short-value-1', JWT_REFRESH_SECRET: 'short-value-1', MONGODB_URI: 'wrong-value-2' };
    const report = JSON.stringify(checkEnvironment(env));
    expect(report).toContain('JWT_SECRET');
    expect(report).not.toMatch(/short-value-1|wrong-value-2/);
  });

  it('refuses a server secret copied into the public website settings', () => {
    expect(checkEnvironment({ ...complete(), VITE_GEMINI_API_KEY: 'x' }).errors[0]).toContain('VITE_GEMINI_API_KEY');
  });

  it('keeps .env.example equal to the list, without values', () => {
    const file = fs.readFileSync(path.join(__dirname, '../../../.env.example'), 'utf8');
    expect(file).toBe(renderEnvExample()); // Out of date? npm run env:example
    for (const line of file.split('\n')) expect(line).toMatch(/^(#.*|[A-Z0-9_]+=)?$/);
  });

  it('knows every variable the server code reads', () => {
    const root = path.join(__dirname, '../..');
    const read = new Set<string>();
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (['__tests__', 'scripts', 'node_modules'].includes(entry.name)) continue;
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(file);
        else if (entry.name.endsWith('.ts')) for (const m of fs.readFileSync(file, 'utf8').matchAll(/process\.env\.([A-Z][A-Z0-9_]+)/g)) read.add(m[1]);
      }
    };
    walk(root);
    const known = new Set(ENV_VARIABLES.map((v) => v.name));
    expect([...read].filter((name) => !known.has(name)).sort()).toEqual([]);
  });
});
