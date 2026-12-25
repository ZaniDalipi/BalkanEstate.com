import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findBuildProblems } from '../../../scripts/security/buildRules.mjs';
import { ALLOW_COMMENT, findSecrets, isSecretFile } from '../../../scripts/security/secretRules.mjs';

/** Made here, so that no file in Git holds anything shaped like a key. */
const letters = (length: number) => Array.from({ length }, (_, i) => 'aB3dE5gH7jK9mN'[i % 14]).join('');
const FAKE = {
  'Google API key': `const key = '${'AI'}za${letters(35)}'`,
  'Private key': `-----BEGIN RSA ${'PRIVATE'} KEY-----`,
  'Stripe secret key': `${'sk'}_live_${letters(24)}`,
  'AWS access key': `${'AK'}IA${'ABCD2EFG'.repeat(2)}`,
  'GitHub token': `${'gh'}p_${letters(36)}`,
  'Database address with a password': `mongodb+srv://app:${letters(16)}@cluster0.mongodb.net/live`,
  'Secret in a setting': `JWT_${'SEC'}RET=${letters(40)}`,
};

describe('secret scan', () => {
  it.each(Object.entries(FAKE))('finds a %s and says only where', (kind, line) => {
    const found = findSecrets(`first line\n${line}`);
    expect(found).toEqual([{ line: 2, kind }]);
  });

  it('is quiet about names, examples and code that reads a setting', () => {
    const text = [
      'JWT_SECRET=',
      'JWT_SECRET=your-super-secret-key-goes-here-1',
      'const secret = process.env.JWT_SECRET;',
      'mongodb://localhost:27017/balkan-estate',
      'JWT_SECRET=${JWT_SECRET:?JWT_SECRET must be set in .env}',
    ].join('\n');
    expect(findSecrets(text)).toEqual([]);
  });

  it('can be told that a line is fine', () => {
    expect(findSecrets(`${FAKE['GitHub token']} // ${ALLOW_COMMENT}: made up`)).toEqual([]);
  });

  it('knows which files never belong in Git', () => {
    for (const file of ['.env', 'backend/.env.production', 'ssl/privkey.pem', 'AuthKey.p8', 'service-account.json']) expect(isSecretFile(file)).toBe(true);
    for (const file of ['.env.example', 'backend/.env.example', 'src/environment.ts']) expect(isSecretFile(file)).toBe(false);
  });
});

describe('build check', () => {
  const mapsKey = `${'AI'}za${letters(35)}`;

  it('refuses source maps, server settings and keys', () => {
    expect(findBuildProblems('assets/a.js.map', '{}', undefined)).toEqual(['assets/a.js.map: source map']);
    expect(findBuildProblems('a.js', 'e.VITE_GEMINI_API_KEY', undefined)).toHaveLength(1);
    expect(findBuildProblems('a.js', `k="${mapsKey}"`, undefined)).toEqual(['a.js: Google API key']);
  });

  it('accepts the public Google Maps key it was told about', () => {
    expect(findBuildProblems('a.js', `k="${mapsKey}"`, mapsKey)).toEqual([]);
  });
});

describe('.env.example', () => {
  it('holds names only', () => {
    const settings = readFileSync('.env.example', 'utf8').split('\n').filter((line) => line && !line.startsWith('#'));
    for (const setting of settings) expect(setting).toMatch(/^VITE_[A-Z0-9_]+=$/);
  });
});
