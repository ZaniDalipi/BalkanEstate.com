/** The tables in docs/security name what the code has: a new setting, limit, permission or event is written down too. */
process.env.SKIP_TEST_DB = 'true';

import fs from 'fs';
import path from 'path';
import { ENV_VARIABLES } from '../../config/environment';
import { DEVELOPMENT_PERMISSIONS } from '../../modules/residences/domain/developments';
import { SECURITY_EVENTS } from '../../infrastructure/audit/securityEvents';
import { RATE_RULES } from '../../infrastructure/rateLimiting/rules';
import { UPLOAD_POLICIES } from '../../modules/uploads/domain/uploadPolicies';

const FOLDER = path.resolve(__dirname, '../../../../docs/security');
const page = (name: string): string => fs.readFileSync(path.join(FOLDER, name), 'utf8');
const missing = (names: readonly string[], text: string): string[] => names.filter((name) => !text.includes(`\`${name}\``));

describe('docs/security', () => {
  it('names every setting of the server', () => {
    expect(missing(ENV_VARIABLES.map(({ name }) => name), page('ENVIRONMENT_CONFIGURATION.md'))).toEqual([]);
  });

  it('gives every limit with its number', () => {
    const text = page('RATE_LIMITING.md');
    expect(Object.entries(RATE_RULES).filter(([name, { max }]) => !text.includes(`| \`${name}\` | ${max} |`))).toEqual([]);
  });

  it('names every kind of upload and every permission of a residence', () => {
    expect(missing(Object.keys(UPLOAD_POLICIES), page('FILE_UPLOAD_SECURITY.md'))).toEqual([]);
    expect(missing(DEVELOPMENT_PERMISSIONS, page('AUTHORIZATION_POLICIES.md'))).toEqual([]);
  });

  it('says what the events that need a look mean', () => {
    const needsALook = Object.entries(SECURITY_EVENTS).filter(([, { severity }]) => severity !== 'info').map(([type]) => type);
    expect(missing(needsALook, page('INCIDENT_RESPONSE.md'))).toEqual([]);
  });

  it('links only to pages that exist', () => {
    const dead = fs.readdirSync(FOLDER).flatMap((file) =>
      [...page(file).matchAll(/\]\((?!https?:)([^)#]+)(?:#[^)]*)?\)/g)].map(([, target]) => target).filter((target) => !fs.existsSync(path.join(FOLDER, target))).map((target) => `${file} → ${target}`));
    expect(dead).toEqual([]);
  });
});
